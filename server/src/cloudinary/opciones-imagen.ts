import { BadRequestException } from '@nestjs/common';
import type { MulterModuleOptions } from '@nestjs/platform-express';

/**
 * Opciones del FileInterceptor para todas las imágenes (perfil y publicaciones):
 * máximo 2 MB y solo archivos de tipo imagen.
 */
export const OPCIONES_IMAGEN: MulterModuleOptions = {
  limits: { fileSize: 1024 * 1024 * 2 },
  fileFilter: (_req, archivo, cb) => {
    if (!archivo.mimetype.startsWith('image/')) {
      return cb(new BadRequestException('El archivo debe ser una imagen'), false);
    }
    cb(null, true);
  },
};
