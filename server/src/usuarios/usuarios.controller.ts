import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ParseObjectIdPipe } from '@nestjs/mongoose';
import { UsuariosService } from './usuarios.service.js';
import { CreateUsuarioAdminDto } from './dto/create-usuario-admin.dto.js';
import { TokenGuard } from '../auth/token/token.guard.js';
import { AdminGuard } from '../auth/admin.guard.js';
import { UsuarioActual } from '../auth/usuario-actual.decorator.js';
import type { PayloadToken } from '../auth/usuario-actual.decorator.js';
import { CloudinaryService } from '../cloudinary/cloudinary.service.js';
import { OPCIONES_IMAGEN } from '../cloudinary/opciones-imagen.js';

@Controller('usuarios')
@UseGuards(TokenGuard) // todas las rutas requieren estar logueado
export class UsuariosController {
  constructor(
    private readonly usuariosService: UsuariosService,
    private readonly cloudinaryService: CloudinaryService,
  ) {}

  @Get('me')
  async me(@UsuarioActual() usuario: PayloadToken) {
    const encontrado = await this.usuariosService.findById(usuario.sub);
    if (!encontrado) throw new NotFoundException('Usuario no encontrado');
    return encontrado;
  }

  // ----- Dashboard (Sprint 4): solo administradores -----

  /** GET /usuarios: listado de todos los usuarios */
  @Get()
  @UseGuards(AdminGuard)
  findAll() {
    return this.usuariosService.findAll();
  }

  /** POST /usuarios: alta eligiendo el perfil (multipart, igual que el registro). 201 */
  @Post()
  @UseGuards(AdminGuard)
  @UseInterceptors(FileInterceptor('imagenPerfil', OPCIONES_IMAGEN))
  async create(
    @Body() dto: CreateUsuarioAdminDto,
    @UploadedFile() imagenPerfil: Express.Multer.File,
  ) {
    if (!imagenPerfil) {
      throw new BadRequestException('La imagen de perfil es obligatoria');
    }
    // Primero se controla que no esté repetido, así no se sube una imagen que no se va a usar
    await this.usuariosService.verificarDisponible(dto.correo, dto.nombreUsuario);
    const url = await this.cloudinaryService.subirImagen(imagenPerfil, 'perfiles');
    return this.usuariosService.create(dto, url, dto.perfil);
  }

  /** DELETE /usuarios/:id: baja lógica (deshabilitar). Ya no podrá iniciar sesión. */
  @Delete(':id')
  @UseGuards(AdminGuard)
  deshabilitar(@Param('id', ParseObjectIdPipe) id: string, @UsuarioActual() admin: PayloadToken) {
    return this.usuariosService.cambiarHabilitado(id, false, admin.sub);
  }

  /** POST /usuarios/:id/habilitar: alta lógica (rehabilitar). */
  @Post(':id/habilitar')
  @HttpCode(200)
  @UseGuards(AdminGuard)
  habilitar(@Param('id', ParseObjectIdPipe) id: string, @UsuarioActual() admin: PayloadToken) {
    return this.usuariosService.cambiarHabilitado(id, true, admin.sub);
  }
}
