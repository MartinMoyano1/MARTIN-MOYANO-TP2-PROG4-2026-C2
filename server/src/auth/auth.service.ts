import { Injectable, UnauthorizedException } from '@nestjs/common';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { UsuariosService } from '../usuarios/usuarios.service.js';
import { CreateUsuarioDto } from '../usuarios/dto/create-usuario.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { DURACION_TOKEN_SEGUNDOS, obtenerSecretoJwt } from './jwt.config.js';
import type { PayloadToken } from './usuario-actual.decorator.js';

export const MENSAJE_DESHABILITADO =
  'Tu cuenta está deshabilitada. Comunicate con un administrador.';

@Injectable()
export class AuthService {
  constructor(private readonly usuariosService: UsuariosService) {}

  /** 409 si el correo o el usuario ya existen (se llama ANTES de subir la imagen). */
  verificarDisponible(dto: CreateUsuarioDto) {
    return this.usuariosService.verificarDisponible(dto.correo, dto.nombreUsuario);
  }

  async registro(dto: CreateUsuarioDto, imagenPerfil: string) {
    const usuario = await this.usuariosService.create(dto, imagenPerfil);
    return { token: this.generarToken(usuario!), usuario };
  }

  async login({ identificador, contrasena }: LoginDto) {
    const encontrado =
      await this.usuariosService.findByIdentificadorConContrasena(identificador);

    // Mismo mensaje para usuario inexistente y contraseña incorrecta
    if (!encontrado || !(await bcrypt.compare(contrasena, encontrado.contrasena))) {
      throw new UnauthorizedException('Usuario o contraseña incorrectos');
    }
    // Sprint 4: un usuario deshabilitado no puede ingresar y se le avisa
    if (!encontrado.habilitado) {
      throw new UnauthorizedException(MENSAJE_DESHABILITADO);
    }

    const usuario = await this.usuariosService.findById(encontrado.id);
    return { token: this.generarToken(usuario!), usuario };
  }

  /**
   * Sprint 3 - autorizar: el token ya fue validado por el TokenGuard.
   * Además se controla que el usuario exista y siga habilitado.
   */
  async autorizar(payload: PayloadToken) {
    const usuario = await this.usuariosService.findById(payload.sub);
    if (!usuario) throw new UnauthorizedException('El usuario ya no existe');
    if (!usuario.habilitado) throw new UnauthorizedException(MENSAJE_DESHABILITADO);
    return { usuario };
  }

  /** Sprint 3 - refrescar: nuevo token con la MISMA payload y 15 minutos más. */
  async refrescar(payload: PayloadToken) {
    await this.autorizar(payload); // un usuario deshabilitado no puede extender la sesión
    return { token: this.firmar({ sub: payload.sub, nombreUsuario: payload.nombreUsuario, perfil: payload.perfil }) };
  }

  generarToken(usuario: { id: string; nombreUsuario: string; perfil: string }) {
    return this.firmar({ sub: usuario.id, nombreUsuario: usuario.nombreUsuario, perfil: usuario.perfil });
  }

  private firmar(payload: { sub: string; nombreUsuario: string; perfil: string }) {
    return jwt.sign(payload, obtenerSecretoJwt(), { expiresIn: DURACION_TOKEN_SEGUNDOS });
  }
}
