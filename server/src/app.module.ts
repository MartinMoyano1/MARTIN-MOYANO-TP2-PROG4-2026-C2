import { Module } from '@nestjs/common';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from './auth/auth.module.js';
import { UsuariosModule } from './usuarios/usuarios.module.js';
import { PublicacionesModule } from './publicaciones/publicaciones.module.js';
import { CloudinaryModule } from './cloudinary/cloudinary.module.js';
import { HealthModule } from './health/health.module.js';
import { LoggerInterceptor } from './interceptors/logger.interceptor.js';

@Module({
  imports: [
    // Lee el archivo .env y deja las variables disponibles en toda la app
    ConfigModule.forRoot({ isGlobal: true }),

    // Conexión a MongoDB con la URI del .env (MONGO_URI)
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: config.getOrThrow<string>('MONGO_URI'),
      }),
    }),

    // Límite de pedidos por IP (TTL, como en la clase 15): evita que alguien
    // pruebe contraseñas por fuerza bruta o sature el servidor. Si se pasa: 429.
    ThrottlerModule.forRoot({
      throttlers: [
        { name: 'corto', ttl: 1000, limit: 15 }, // 15 pedidos por segundo
        { name: 'largo', ttl: 60000, limit: 300 }, // 300 pedidos por minuto
      ],
      skipIf: () => process.env.NODE_ENV === 'test', // los tests hacen muchos pedidos seguidos
    }),

    CloudinaryModule,
    UsuariosModule,
    AuthModule,
    PublicacionesModule,
    HealthModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    { provide: APP_GUARD, useClass: ThrottlerGuard }, // aplica el límite a todas las rutas
    { provide: APP_INTERCEPTOR, useClass: LoggerInterceptor }, // loguea todas las rutas
  ],
})
export class AppModule {}
