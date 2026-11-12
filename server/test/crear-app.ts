import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { CloudinaryService } from '../src/cloudinary/cloudinary.service.js';

export const IMAGEN = Buffer.from('imagen-de-prueba');

/**
 * Levanta la app completa contra una MongoDB en memoria.
 * Cloudinary se reemplaza por un falso para no subir archivos reales.
 */
export async function crearApp() {
  const mongo = await MongoMemoryServer.create();
  process.env.MONGO_URI = mongo.getUri('red-social-test');
  process.env.JWT_SECRET = 'secreto-de-test';

  // Import dinámico para que lea las variables recién definidas
  const { AppModule } = await import('../src/app.module.js');

  const modulo = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(CloudinaryService)
    .useValue({
      subirImagen: async (_archivo: unknown, carpeta: string) =>
        `https://res.cloudinary.com/demo/${carpeta}/foto.png`,
    })
    .compile();

  const app: INestApplication = modulo.createNestApplication();
  app.use(cookieParser());
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  await app.init();

  const cerrar = async () => {
    await app.close();
    await mongo.stop();
  };

  return { app, server: app.getHttpServer(), cerrar };
}

/** Registra un usuario y devuelve { token, usuario }. */
export async function registrarUsuario(server: any, sufijo: string) {
  const res = await request(server)
    .post('/auth/registro')
    .field('nombre', `Nombre ${sufijo}`)
    .field('apellido', 'Apellido')
    .field('correo', `${sufijo}@correo.com`)
    .field('nombreUsuario', sufijo)
    .field('contrasena', 'Clave1234')
    .field('fechaNacimiento', '2000-01-01')
    .field('descripcion', 'Descripción')
    .attach('imagenPerfil', IMAGEN, { filename: 'foto.png', contentType: 'image/png' })
    .expect(201);
  return res.body as { token: string; usuario: { _id: string } };
}
