import { Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary } from 'cloudinary';

@Injectable()
export class CloudinaryService {
  private logger = new Logger('Cloudinary');
  private configurado: boolean;

  constructor(config: ConfigService) {
    const api_key = config.get<string>('CLOUDINARY_API_KEY');
    const api_secret = config.get<string>('CLOUDINARY_API_SECRET');
    const cloud_name = config.get<string>('CLOUDINARY_CLOUD_NAME');

    this.configurado = Boolean(api_key && api_secret && cloud_name);

    if (this.configurado) {
      cloudinary.config({ api_key, api_secret, cloud_name });
    } else {
      // Solo para desarrollo local: sin credenciales, las imágenes se guardan
      // embebidas (data URI) en la base. En producción SIEMPRE configurar Cloudinary.
      this.logger.warn('Cloudinary sin configurar: las imágenes se guardarán embebidas (solo desarrollo)');
    }
  }

  /** Sube la imagen a Cloudinary y devuelve la URL segura (https). */
  async subirImagen(archivo: Express.Multer.File, carpeta: string) {
    // Cloudinary acepta la imagen como "data URI": data:image/png;base64,....
    const base64 = archivo.buffer.toString('base64');
    const uri = `data:${archivo.mimetype};base64,${base64}`;

    if (!this.configurado) return uri;

    try {
      const resultado = await cloudinary.uploader.upload(uri, {
        folder: `red-social/${carpeta}`,
        public_id: `${Date.now()}`,
      });
      return resultado.secure_url;
    } catch (error) {
      this.logger.error('Error al subir la imagen', error as Error);
      throw new InternalServerErrorException('No se pudo guardar la imagen. Intentá nuevamente.');
    }
  }
}
