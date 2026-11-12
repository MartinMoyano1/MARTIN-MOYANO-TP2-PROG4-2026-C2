import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  Post,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { AuthService } from './auth.service.js';
import { LoginDto } from './dto/login.dto.js';
import { CreateUsuarioDto } from '../usuarios/dto/create-usuario.dto.js';
import { CloudinaryService } from '../cloudinary/cloudinary.service.js';
import { DURACION_TOKEN_SEGUNDOS } from './jwt.config.js';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly cloudinaryService: CloudinaryService,
  ) {}

  @Post('registro')
  @UseInterceptors(
    FileInterceptor('imagenPerfil', {
      limits: { fileSize: 1024 * 1024 * 2 },
      fileFilter: (_req, archivo, cb) => {
        if (!archivo.mimetype.startsWith('image/')) {
          return cb(new BadRequestException('El archivo debe ser una imagen'), false);
        }
        cb(null, true);
      },
    }),
  )
  async registro(
    @Body() dto: CreateUsuarioDto,
    @UploadedFile() imagenPerfil: Express.Multer.File,
    @Res({ passthrough: true }) res: Response,
  ) {
    if (!imagenPerfil) {
      throw new BadRequestException('La imagen de perfil es obligatoria');
    }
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

  private guardarCookie(res: Response, token: string) {
    res.cookie('token', token, {
      httpOnly: true,
      sameSite: 'none',
      secure: true,
      maxAge: DURACION_TOKEN_SEGUNDOS * 1000,
    });
  }
}
