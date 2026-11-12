import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ParseObjectIdPipe } from '@nestjs/mongoose';
import { PublicacionesService } from './publicaciones.service.js';
import { CreatePublicacionDto } from './dto/create-publicacion.dto.js';
import { ListarPublicacionesDto } from './dto/listar-publicaciones.dto.js';
import { TokenGuard } from '../auth/token/token.guard.js';
import { UsuarioActual } from '../auth/usuario-actual.decorator.js';
import type { PayloadToken } from '../auth/usuario-actual.decorator.js';
import { CloudinaryService } from '../cloudinary/cloudinary.service.js';

@Controller('publicaciones')
@UseGuards(TokenGuard) // todas las rutas requieren estar logueado
export class PublicacionesController {
  constructor(
    private readonly publicacionesService: PublicacionesService,
    private readonly cloudinaryService: CloudinaryService,
  ) {}

  /** Alta: título, mensaje e imagen opcional (multipart/form-data). 201 Created */
  @Post()
  @UseInterceptors(
    FileInterceptor('imagen', {
      limits: { fileSize: 1024 * 1024 * 2 },
      fileFilter: (_req, archivo, cb) => {
        if (!archivo.mimetype.startsWith('image/')) {
          return cb(new BadRequestException('El archivo debe ser una imagen'), false);
        }
        cb(null, true);
      },
    }),
  )
  async create(
    @Body() dto: CreatePublicacionDto,
    @UsuarioActual() usuario: PayloadToken,
    @UploadedFile() imagen?: Express.Multer.File,
  ) {
    const imagenUrl = imagen
      ? await this.cloudinaryService.subirImagen(imagen, 'publicaciones')
      : undefined;
    return this.publicacionesService.create(dto, usuario.sub, imagenUrl);
  }

  /** Listado: ?orden=fecha|meGusta &usuario=<id> &offset=0 &limit=10 */
  @Get()
  findAll(@Query() query: ListarPublicacionesDto) {
    return this.publicacionesService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseObjectIdPipe) id: string) {
    return this.publicacionesService.findOneActiva(id);
  }

  /** Baja lógica: solo el autor o un administrador. */
  @Delete(':id')
  remove(@Param('id', ParseObjectIdPipe) id: string, @UsuarioActual() usuario: PayloadToken) {
    return this.publicacionesService.remove(id, usuario);
  }

  /** Dar "me gusta" (uno por usuario). 201 Created */
  @Post(':id/me-gusta')
  darMeGusta(@Param('id', ParseObjectIdPipe) id: string, @UsuarioActual() usuario: PayloadToken) {
    return this.publicacionesService.darMeGusta(id, usuario.sub);
  }

  /** Quitar "me gusta" (solo si antes lo había dado). */
  @Delete(':id/me-gusta')
  quitarMeGusta(
    @Param('id', ParseObjectIdPipe) id: string,
    @UsuarioActual() usuario: PayloadToken,
  ) {
    return this.publicacionesService.quitarMeGusta(id, usuario.sub);
  }
}
