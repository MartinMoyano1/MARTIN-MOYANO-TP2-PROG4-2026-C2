import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  Post,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { AuthService } from './auth.service.js';
import { LoginDto } from './dto/login.dto.js';
import { CreateUsuarioDto } from '../usuarios/dto/create-usuario.dto.js';
import { CloudinaryService } from '../cloudinary/cloudinary.service.js';
import { DURACION_TOKEN_SEGUNDOS } from './jwt.config.js';
import { OPCIONES_IMAGEN } from '../cloudinary/opciones-imagen.js';
import { TokenGuard } from './token/token.guard.js';
import { UsuarioActual } from './usuario-actual.decorator.js';
import type { PayloadToken } from './usuario-actual.decorator.js';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly cloudinaryService: CloudinaryService,
  ) {}

  @Post('registro')
  @UseInterceptors(FileInterceptor('imagenPerfil', OPCIONES_IMAGEN))
  async registro(
    @Body() dto: CreateUsuarioDto,
    @UploadedFile() imagenPerfil: Express.Multer.File,
    @Res({ passthrough: true }) res: Response,
  ) {
    if (!imagenPerfil) {
      throw new BadRequestException('La imagen de perfil es obligatoria');
    }
    // Primero se controla que no esté repetido, así no se sube una imagen que no se va a usar
    await this.authService.verificarDisponible(dto);
    const url = await this.cloudinaryService.subirImagen(imagenPerfil, 'perfiles');
    const respuesta = await this.authService.registro(dto, url);
    this.guardarCookie(res, respuesta.token);
    return respuesta; // 201 Created
  }

  @Post('login')
  @HttpCode(200)
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response) {
    const respuesta = await this.authService.login(dto);
    this.guardarCookie(res, respuesta.token);
    return respuesta;
  }

  /**
   * POST /auth/autorizar (Sprint 3): lo llama la pantalla "cargando" al abrir la app.
   * El TokenGuard ya respondió 401 si el token falta, es inválido o venció.
   * Acá además se verifica que el usuario siga existiendo y esté habilitado.
   */
  @Post('autorizar')
  @HttpCode(200)
  @UseGuards(TokenGuard)
  autorizar(@UsuarioActual() usuario: PayloadToken) {
    return this.authService.autorizar(usuario);
  }

  /** POST /auth/refrescar (Sprint 3): nuevo token con la misma payload y 15 minutos más. */
  @Post('refrescar')
  @HttpCode(200)
  @UseGuards(TokenGuard)
  async refrescar(
    @UsuarioActual() usuario: PayloadToken,
    @Res({ passthrough: true }) res: Response,
  ) {
    const respuesta = await this.authService.refrescar(usuario);
    this.guardarCookie(res, respuesta.token);
    return respuesta;
  }

  private guardarCookie(res: Response, token: string) {
    res.cookie('token', token, {
      httpOnly: true,
      sameSite: 'none',
      secure: true,
      maxAge: DURACION_TOKEN_SEGUNDOS * 1000,
    });
  }
}
