import request from 'supertest';
import { crearApp, IMAGEN, registrarUsuario } from './crear-app.js';

describe('Publicaciones + me gusta + comentarios (e2e)', () => {
  let server: any;
  let cerrar: () => Promise<void>;
  let ana: { token: string; usuario: { _id: string } };
  let beto: { token: string; usuario: { _id: string } };

  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

  const publicar = (token: string, titulo: string, conImagen = false) => {
    const req = request(server)
      .post('/publicaciones')
      .set(auth(token))
      .field('titulo', titulo)
      .field('mensaje', `Mensaje de ${titulo}`);
    if (conImagen) req.attach('imagen', IMAGEN, { filename: 'p.png', contentType: 'image/png' });
    return req;
  };

  beforeAll(async () => {
    ({ server, cerrar } = await crearApp());
    ana = await registrarUsuario(server, 'ana');
    beto = await registrarUsuario(server, 'beto');
  }, 120_000);

  afterAll(async () => {
    await cerrar?.();
  });

  describe('POST /publicaciones', () => {
    it('requiere token (401)', async () => {
      await request(server).post('/publicaciones').send({ titulo: 'a', mensaje: 'b' }).expect(401);
    });

    it('crea una publicación sin imagen (201) asociada al usuario', async () => {
      const res = await publicar(ana.token, 'Primera').expect(201);
      expect(res.body.titulo).toBe('Primera');
      expect(res.body.imagenUrl).toBeUndefined();
      expect(res.body.usuario.nombreUsuario).toBe('ana');
      expect(res.body.cantidadMeGusta).toBe(0);
    });

    it('crea una publicación con imagen y guarda la URL', async () => {
      const res = await publicar(ana.token, 'Con foto', true).expect(201);
      expect(res.body.imagenUrl).toContain('publicaciones');
    });

    it('valida título y mensaje (400)', async () => {
      await request(server).post('/publicaciones').set(auth(ana.token)).send({ titulo: '' }).expect(400);
    });
  });

  describe('GET /publicaciones', () => {
    beforeAll(async () => {
      await publicar(beto.token, 'De Beto 1').expect(201);
      await publicar(beto.token, 'De Beto 2').expect(201);
    });

    it('lista por fecha (más nuevas primero) con total', async () => {
      const res = await request(server).get('/publicaciones').set(auth(ana.token)).expect(200);
      expect(res.body.total).toBe(4);
      expect(res.body.publicaciones.map((p: any) => p.titulo)).toEqual([
        'De Beto 2',
        'De Beto 1',
        'Con foto',
        'Primera',
      ]);
    });

    it('pagina con offset y limit', async () => {
      const res = await request(server)
        .get('/publicaciones?offset=2&limit=1')
        .set(auth(ana.token))
        .expect(200);
      expect(res.body.publicaciones).toHaveLength(1);
      expect(res.body.publicaciones[0].titulo).toBe('Con foto');
      expect(res.body.total).toBe(4);
    });

    it('filtra por usuario', async () => {
      const res = await request(server)
        .get(`/publicaciones?usuario=${beto.usuario._id}`)
        .set(auth(ana.token))
        .expect(200);
      expect(res.body.total).toBe(2);
      expect(res.body.publicaciones.every((p: any) => p.usuario.nombreUsuario === 'beto')).toBe(true);
    });

    it('rechaza parámetros inválidos (400)', async () => {
      await request(server).get('/publicaciones?orden=cualquiera').set(auth(ana.token)).expect(400);
      await request(server).get('/publicaciones?limit=0').set(auth(ana.token)).expect(400);
      await request(server).get('/publicaciones?usuario=123').set(auth(ana.token)).expect(400);
    });
  });

  describe('me gusta', () => {
    let primera: any;

    beforeAll(async () => {
      const res = await request(server).get('/publicaciones').set(auth(ana.token));
      primera = res.body.publicaciones.find((p: any) => p.titulo === 'Primera');
    });

    it('da me gusta (201) una sola vez por usuario', async () => {
      const res = await request(server)
        .post(`/publicaciones/${primera._id}/me-gusta`)
        .set(auth(beto.token))
        .expect(201);
      expect(res.body.cantidadMeGusta).toBe(1);
      expect(res.body.meGusta).toContain(beto.usuario._id);

      await request(server).post(`/publicaciones/${primera._id}/me-gusta`).set(auth(beto.token)).expect(409);
    });

    it('ordena por cantidad de me gusta', async () => {
      const res = await request(server).get('/publicaciones?orden=meGusta').set(auth(ana.token)).expect(200);
      expect(res.body.publicaciones[0].titulo).toBe('Primera');
    });

    it('quita el me gusta solo si lo había dado', async () => {
      await request(server).delete(`/publicaciones/${primera._id}/me-gusta`).set(auth(ana.token)).expect(409);

      const res = await request(server)
        .delete(`/publicaciones/${primera._id}/me-gusta`)
        .set(auth(beto.token))
        .expect(200);
      expect(res.body.cantidadMeGusta).toBe(0);
    });

    it('devuelve 404 si la publicación no existe y 400 si el id es inválido', async () => {
      await request(server)
        .post('/publicaciones/64b000000000000000000000/me-gusta')
        .set(auth(ana.token))
        .expect(404);
      await request(server).post('/publicaciones/no-es-un-id/me-gusta').set(auth(ana.token)).expect(400);
    });
  });

  describe('comentarios', () => {
    let publicacionId: string;
    let comentarioId: string;

    beforeAll(async () => {
      const res = await publicar(ana.token, 'Para comentar').expect(201);
      publicacionId = res.body._id;
    });

    it('agrega comentarios (201) con usuario y fecha', async () => {
      const res = await request(server)
        .post(`/publicaciones/${publicacionId}/comentarios`)
        .set(auth(beto.token))
        .send({ mensaje: 'Primer comentario' })
        .expect(201);
      expect(res.body.usuario.nombreUsuario).toBe('beto');
      expect(res.body.createdAt).toBeTruthy();
      expect(res.body.modificado).toBe(false);
      comentarioId = res.body._id;

      await request(server)
        .post(`/publicaciones/${publicacionId}/comentarios`)
        .set(auth(ana.token))
        .send({ mensaje: 'Segundo comentario' })
        .expect(201);
    });

    it('lista los comentarios más recientes primero y pagina', async () => {
      const res = await request(server)
        .get(`/publicaciones/${publicacionId}/comentarios?limit=1`)
        .set(auth(ana.token))
        .expect(200);
      expect(res.body.total).toBe(2);
      expect(res.body.comentarios).toHaveLength(1);
      expect(res.body.comentarios[0].mensaje).toBe('Segundo comentario');
    });

    it('solo el autor edita y queda marcado como modificado', async () => {
      await request(server)
        .put(`/comentarios/${comentarioId}`)
        .set(auth(ana.token))
        .send({ mensaje: 'Hackeado' })
        .expect(403);

      const res = await request(server)
        .put(`/comentarios/${comentarioId}`)
        .set(auth(beto.token))
        .send({ mensaje: 'Editado' })
        .expect(200);
      expect(res.body.mensaje).toBe('Editado');
      expect(res.body.modificado).toBe(true);
    });

    it('rechaza comentarios vacíos (400)', async () => {
      await request(server)
        .post(`/publicaciones/${publicacionId}/comentarios`)
        .set(auth(ana.token))
        .send({ mensaje: '' })
        .expect(400);
    });
  });

  describe('DELETE /publicaciones/:id (baja lógica)', () => {
    let deAna: string;

    beforeAll(async () => {
      const res = await publicar(ana.token, 'A borrar').expect(201);
      deAna = res.body._id;
    });

    it('otro usuario no puede borrarla (403)', async () => {
      await request(server).delete(`/publicaciones/${deAna}`).set(auth(beto.token)).expect(403);
    });

    it('el autor la borra (200) y deja de listarse', async () => {
      await request(server).delete(`/publicaciones/${deAna}`).set(auth(ana.token)).expect(200);

      const lista = await request(server).get('/publicaciones?limit=50').set(auth(ana.token));
      expect(lista.body.publicaciones.some((p: any) => p._id === deAna)).toBe(false);

      await request(server).get(`/publicaciones/${deAna}`).set(auth(ana.token)).expect(404);
      await request(server).delete(`/publicaciones/${deAna}`).set(auth(ana.token)).expect(404);
    });
  });
});
