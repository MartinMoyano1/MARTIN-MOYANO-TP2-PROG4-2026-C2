import request from 'supertest';
import { getModelToken } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { crearApp, IMAGEN, registrarUsuario } from './crear-app.js';
import { Usuario } from '../src/usuarios/entities/usuario.entity.js';
import { DURACION_TOKEN_SEGUNDOS } from '../src/auth/jwt.config.js';

describe('Sprint 3 y 4: autorizar, refrescar, administración y estadísticas (e2e)', () => {
  let server: any;
  let cerrar: () => Promise<void>;
  let usuarioModel: Model<Usuario>;
  let admin: { token: string; usuario: { _id: string } };
  let ana: { token: string; usuario: { _id: string } };

  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });
  const login = (identificador: string, contrasena = 'Clave1234') =>
    request(server).post('/auth/login').send({ identificador, contrasena });

  beforeAll(async () => {
    const creado = await crearApp();
    server = creado.server;
    cerrar = creado.cerrar;
    usuarioModel = creado.app.get(getModelToken(Usuario.name));

    // El primer administrador se define directamente en la base
    await registrarUsuario(server, 'jefa');
    await usuarioModel.updateOne({ nombreUsuario: 'jefa' }, { perfil: 'administrador' });
    admin = (await login('jefa').expect(200)).body;

    ana = await registrarUsuario(server, 'ana');
  }, 120_000);

  afterAll(async () => {
    await cerrar?.();
  });

  describe('POST /auth/autorizar', () => {
    it('sin token devuelve 401', async () => {
      await request(server).post('/auth/autorizar').expect(401);
    });

    it('con token inválido devuelve 401', async () => {
      await request(server).post('/auth/autorizar').set(auth('no-es-un-token')).expect(401);
    });

    it('con token válido devuelve los datos del usuario (200)', async () => {
      const res = await request(server).post('/auth/autorizar').set(auth(ana.token)).expect(200);
      expect(res.body.usuario.nombreUsuario).toBe('ana');
      expect(res.body.usuario.contrasena).toBeUndefined();
    });
  });

  describe('POST /auth/refrescar', () => {
    it('sin token devuelve 401', async () => {
      await request(server).post('/auth/refrescar').expect(401);
    });

    it('devuelve un token nuevo con la misma payload y 15 minutos', async () => {
      const res = await request(server).post('/auth/refrescar').set(auth(ana.token)).expect(200);
      const payload = JSON.parse(Buffer.from(res.body.token.split('.')[1], 'base64url').toString());
      expect(payload.sub).toBe(ana.usuario._id);
      expect(payload.nombreUsuario).toBe('ana');
      expect(payload.perfil).toBe('usuario');
      expect(payload.exp - payload.iat).toBe(DURACION_TOKEN_SEGUNDOS);
      await request(server).post('/auth/autorizar').set(auth(res.body.token)).expect(200);
    });
  });

  describe('Dashboard de usuarios (solo administrador)', () => {
    it('un usuario común recibe 403', async () => {
      await request(server).get('/usuarios').set(auth(ana.token)).expect(403);
    });

    it('el administrador lista a los usuarios', async () => {
      const res = await request(server).get('/usuarios').set(auth(admin.token)).expect(200);
      const nombres = res.body.map((u: { nombreUsuario: string }) => u.nombreUsuario);
      expect(nombres).toEqual(expect.arrayContaining(['jefa', 'ana']));
    });

    const alta = (perfil: string, sufijo: string) =>
      request(server)
        .post('/usuarios')
        .set(auth(admin.token))
        .field('nombre', 'Nuevo')
        .field('apellido', 'Usuario')
        .field('correo', `${sufijo}@correo.com`)
        .field('nombreUsuario', sufijo)
        .field('contrasena', 'Clave1234')
        .field('fechaNacimiento', '1999-05-05')
        .field('descripcion', 'Creado desde el dashboard')
        .field('perfil', perfil)
        .attach('imagenPerfil', IMAGEN, { filename: 'f.png', contentType: 'image/png' });

    it('crea un administrador eligiendo el perfil (201)', async () => {
      const res = await alta('administrador', 'otroadmin').expect(201);
      expect(res.body.perfil).toBe('administrador');
      const sesion = await login('otroadmin').expect(200);
      await request(server).get('/usuarios').set(auth(sesion.body.token)).expect(200);
    });

    it('rechaza un perfil inválido (400) y un correo repetido (409)', async () => {
      await alta('superusuario', 'mal').expect(400);
      await alta('usuario', 'ana').expect(409);
    });

    it('un usuario común no puede crear usuarios (403)', async () => {
      await request(server).post('/usuarios').set(auth(ana.token)).expect(403);
    });

    it('deshabilita a un usuario: no puede ingresar y se le avisa', async () => {
      const beto = await registrarUsuario(server, 'beto');
      const res = await request(server)
        .delete(`/usuarios/${beto.usuario._id}`)
        .set(auth(admin.token))
        .expect(200);
      expect(res.body.habilitado).toBe(false);

      const intento = await login('beto').expect(401);
      expect(intento.body.message).toContain('deshabilitada');
      // Su token anterior ya no sirve para autorizar ni refrescar
      await request(server).post('/auth/autorizar').set(auth(beto.token)).expect(401);
      await request(server).post('/auth/refrescar').set(auth(beto.token)).expect(401);

      // Alta lógica: vuelve a poder ingresar
      const habilitado = await request(server)
        .post(`/usuarios/${beto.usuario._id}/habilitar`)
        .set(auth(admin.token))
        .expect(200);
      expect(habilitado.body.habilitado).toBe(true);
      await login('beto').expect(200);
    });

    it('el administrador no puede deshabilitarse a sí mismo (400)', async () => {
      await request(server).delete(`/usuarios/${admin.usuario._id}`).set(auth(admin.token)).expect(400);
    });

    it('devuelve 404 si el usuario no existe', async () => {
      await request(server)
        .delete('/usuarios/64b000000000000000000000')
        .set(auth(admin.token))
        .expect(404);
    });
  });

  describe('PATCH /usuarios/me (editar mi perfil)', () => {
    it('sin token devuelve 401', async () => {
      await request(server).patch('/usuarios/me').send({ nombre: 'X' }).expect(401);
    });

    it('cambia solo los campos enviados y la foto', async () => {
      const res = await request(server)
        .patch('/usuarios/me')
        .set(auth(ana.token))
        .field('nombre', 'Anita')
        .field('descripcion', 'Nueva descripción')
        .attach('imagenPerfil', IMAGEN, { filename: 'n.png', contentType: 'image/png' })
        .expect(200);
      expect(res.body.nombre).toBe('Anita');
      expect(res.body.descripcion).toBe('Nueva descripción');
      expect(res.body.apellido).toBe('Apellido'); // no se tocó
      expect(res.body.imagenPerfil).toContain('perfiles');
      expect(res.body.contrasena).toBeUndefined();
    });

    it('no permite cambiarse el perfil, el correo ni el usuario', async () => {
      const res = await request(server)
        .patch('/usuarios/me')
        .set(auth(ana.token))
        .send({ perfil: 'administrador', correo: 'otro@correo.com', nombreUsuario: 'otro' })
        .expect(200);
      expect(res.body.perfil).toBe('usuario');
      expect(res.body.correo).toBe('ana@correo.com');
      expect(res.body.nombreUsuario).toBe('ana');
    });

    it('valida los datos (400)', async () => {
      await request(server).patch('/usuarios/me').set(auth(ana.token)).send({ nombre: '' }).expect(400);
      await request(server)
        .patch('/usuarios/me')
        .set(auth(ana.token))
        .send({ fechaNacimiento: '2999-01-01' })
        .expect(400);
    });
  });

  describe('Baja de publicaciones por un administrador', () => {
    it('da de baja una publicación ajena y sus comentarios dejan de estar disponibles', async () => {
      const pub = await request(server)
        .post('/publicaciones')
        .set(auth(ana.token))
        .field('titulo', 'De Ana')
        .field('mensaje', 'Hola')
        .expect(201);
      const comentario = await request(server)
        .post(`/publicaciones/${pub.body._id}/comentarios`)
        .set(auth(ana.token))
        .send({ mensaje: 'Primer comentario' })
        .expect(201);

      await request(server).delete(`/publicaciones/${pub.body._id}`).set(auth(admin.token)).expect(200);

      await request(server).get(`/publicaciones/${pub.body._id}`).set(auth(ana.token)).expect(404);
      await request(server)
        .get(`/publicaciones/${pub.body._id}/comentarios`)
        .set(auth(ana.token))
        .expect(404);
      await request(server)
        .put(`/comentarios/${comentario.body._id}`)
        .set(auth(ana.token))
        .send({ mensaje: 'Editado' })
        .expect(404);
    });
  });

  describe('Estadísticas (solo administrador)', () => {
    beforeAll(async () => {
      const p1 = await request(server)
        .post('/publicaciones')
        .set(auth(ana.token))
        .field('titulo', 'Estadística 1')
        .field('mensaje', 'x')
        .expect(201);
      await request(server)
        .post('/publicaciones')
        .set(auth(admin.token))
        .field('titulo', 'Estadística 2')
        .field('mensaje', 'x')
        .expect(201);
      for (const mensaje of ['uno', 'dos', 'tres']) {
        await request(server)
          .post(`/publicaciones/${p1.body._id}/comentarios`)
          .set(auth(admin.token))
          .send({ mensaje })
          .expect(201);
      }
    });

    it('un usuario común recibe 403', async () => {
      await request(server).get('/estadisticas/comentarios-por-dia').set(auth(ana.token)).expect(403);
    });

    it('publicaciones por usuario en el lapso', async () => {
      const res = await request(server)
        .get('/estadisticas/publicaciones-por-usuario')
        .set(auth(admin.token))
        .expect(200);
      const deAna = res.body.datos.find((d: { nombreUsuario: string }) => d.nombreUsuario === 'ana');
      expect(deAna.cantidad).toBe(1); // la que dio de baja el admin no cuenta
    });

    it('comentarios por día (incluye los días en 0)', async () => {
      const desde = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString();
      const res = await request(server)
        .get('/estadisticas/comentarios-por-dia')
        .query({ desde, hasta: new Date().toISOString() })
        .set(auth(admin.token))
        .expect(200);
      expect(res.body.total).toBe(3); // el comentario de la publicación dada de baja no cuenta
      expect(res.body.datos.length).toBeGreaterThanOrEqual(7);
    });

    it('comentarios por publicación', async () => {
      const res = await request(server)
        .get('/estadisticas/comentarios-por-publicacion')
        .set(auth(admin.token))
        .expect(200);
      expect(res.body.datos).toEqual([
        expect.objectContaining({ titulo: 'Estadística 1', cantidad: 3 }),
      ]);
    });

    it('rechaza un lapso inválido (400)', async () => {
      await request(server)
        .get('/estadisticas/comentarios-por-dia')
        .query({ desde: '2026-02-01', hasta: '2026-01-01' })
        .set(auth(admin.token))
        .expect(400);
      await request(server)
        .get('/estadisticas/comentarios-por-dia')
        .query({ desde: 'ayer' })
        .set(auth(admin.token))
        .expect(400);
    });
  });
});
