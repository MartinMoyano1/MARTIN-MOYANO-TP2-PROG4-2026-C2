/// <reference types="multer" /> // tipos de Express.Multer.File (archivos subidos)
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { ConsoleLogger, ValidationPipe } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: new ConsoleLogger({
      colors: true,
      prefix: 'RED-SOCIAL',
      timestamp: true,
    }),
  });

  // En Render el servidor está detrás de un proxy: así req.ip es la IP real
  // del usuario (la usa el límite de pedidos del ThrottlerModule).
  app.set('trust proxy', 1);

  app.use(cookieParser());

  // CORS: qué dominios (el front) pueden llamar a esta API.
  // ORIGIN puede tener varios separados por coma: http://localhost:4200,https://mi-app.vercel.app
  app.enableCors({
    origin: (process.env.ORIGIN ?? 'http://localhost:4200').split(',').map((o) => o.trim()),
    credentials: true, // permite enviar la cookie del token
  });

  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
