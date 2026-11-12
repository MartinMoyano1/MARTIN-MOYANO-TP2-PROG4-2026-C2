import request from 'supertest';
import { crearApp, IMAGEN } from './crear-app.js';

const usuarioValido = {
  nombre: 'Juan',
  apellido: 'Pérez',
  correo: 'Juan@Correo.com',
  nombreUsuario: 'JuanP',
  contrasena: 'Clave1234',
  fechaNacimiento: '2000-05-20',
  descripcion: 'Hola, soy Juan',
};

describe('Auth + Usuarios (e2e)', () => {
  let server: any;
  let cerrar: () => Promise<void>;

  // multipart con todos los campos y una imagen
  const registrar = (campos: Record<string, string> = usuarioValido, conImagen = true) => {
    const req = request(server).post('/auth/registro');
    Object.entries(campos).forEach(([k, v]) => req.field(k, v));
    if (conImagen) req.attach('imagenPerfil', IMAGEN, { filename: 'foto.png', contentType: 'image/png' });
    return req;
  };

  beforeAll(async () => {
    ({ server, cerrar } = await crearApp());
  }, 120_000);

  afterAll(async () => {
    await cerrar?.();
  });

  describe('estado del servidor', () => {
    it('GET / responde ok', async () => {
      const res = await request(server).get('/').expect(200);
      expect(res.body.estado).toBe('ok');
    });

    it('GET /health verifica MongoDB y memoria (200)', async () => {
      const res = await request(server).get('/health').expect(200);
      expect(res.body.status).toBe('ok');
      expect(res.body.info.mongo.status).toBe('up');
    });
  });

  describe('POST /auth/registro', () => {
    it('crea el usuario (201), encripta la contraseña y devuelve token', async () => {
      const res = await registrar().expect(201);

      expect(res.body.token).toBeTruthy();
      expect(res.body.usuario.correo).toBe('juan@correo.com');
      expect(res.body.usuario.nombreUsuario).toBe('juanp');
      expect(res.body.usuario.imagenPerfil).toContain('cloudinary');
      expect(res.body.usuario.contrasena).toBeUndefined();
      expect(res.body.usuario.perfil).toBe('usuario');
      expect(res.headers['set-cookie'][0]).toContain('token=');
    });

    it('rechaza correo duplicado con 409', async () => {
      await registrar({ ...usuarioValido, nombreUsuario: 'otro' }).expect(409);
    });

    it('rechaza nombre de usuario duplicado con 409', async () => {
      await registrar({ ...usuarioValido, correo: 'otro@correo.com' }).expect(409);
    });

    it('no permite registrarse como administrador', async () => {
      const res = await registrar({
        ...usuarioValido,
        correo: 'admin@correo.com',
        nombreUsuario: 'admin',
        perfil: 'administrador',
      }).expect(201);
      expect(res.body.usuario.perfil).toBe('usuario');
    });

    it('rechaza contraseña débil con 400', async () => {
      for (const contrasena of ['corta1A', 'sinmayuscula1', 'SinNumeroAqui']) {
        await registrar({ ...usuarioValido, correo: 'x@x.com', nombreUsuario: 'x', contrasena }).expect(400);
      }
    });

    it('rechaza el registro sin imagen con 400', async () => {
      await registrar({ ...usuarioValido, correo: 'y@y.com', nombreUsuario: 'y' }, false).expect(400);
    });
  });

  describe('POST /auth/login', () => {
    it('loguea por correo (200) y devuelve los datos del usuario', async () => {
      const res = await request(server)
        .post('/auth/login')
        .send({ identificador: 'juan@correo.com', contrasena: 'Clave1234' })
        .expect(200);
      expect(res.body.token).toBeTruthy();
      expect(res.body.usuario.nombre).toBe('Juan');
      expect(res.body.usuario.contrasena).toBeUndefined();
    });

    it('loguea por nombre de usuario sin distinguir mayúsculas', async () => {
      await request(server)
        .post('/auth/login')
        .send({ identificador: 'JUANP', contrasena: 'Clave1234' })
        .expect(200);
    });

    it('rechaza contraseña incorrecta con 401', async () => {
      await request(server)
        .post('/auth/login')
        .send({ identificador: 'juanp', contrasena: 'Incorrecta1' })
        .expect(401);
    });

    it('rechaza usuario inexistente con 401', async () => {
      await request(server)
        .post('/auth/login')
        .send({ identificador: 'nadie', contrasena: 'Clave1234' })
        .expect(401);
    });

    it('rechaza body incompleto con 400', async () => {
      await request(server).post('/auth/login').send({ identificador: 'juanp' }).expect(400);
    });
  });

  describe('GET /usuarios/me', () => {
    it('sin token devuelve 401', async () => {
      await request(server).get('/usuarios/me').expect(401);
    });

    it('con token inválido devuelve 401', async () => {
      await request(server).get('/usuarios/me').set('Authorization', 'Bearer falso').expect(401);
    });

    it('con Bearer devuelve el usuario', async () => {
      const login = await request(server)
        .post('/auth/login')
        .send({ identificador: 'juanp', contrasena: 'Clave1234' });
      const res = await request(server)
        .get('/usuarios/me')
        .set('Authorization', `Bearer ${login.body.token}`)
        .expect(200);
      expect(res.body.nombreUsuario).toBe('juanp');
    });
  });
});
