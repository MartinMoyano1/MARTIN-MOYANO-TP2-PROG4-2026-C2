import { Injectable, UnauthorizedException } from '@nestjs/common';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { UsuariosService } from '../usuarios/usuarios.service.js';
import { CreateUsuarioDto } from '../usuarios/dto/create-usuario.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { DURACION_TOKEN_SEGUNDOS, obtenerSecretoJwt } from './jwt.config.js';

@Injectable()
export class AuthService {
  constructor(private readonly usuariosService: UsuariosService) {}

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
    if (!encontrado.habilitado) {
      throw new UnauthorizedException('Tu cuenta está deshabilitada');
    }

    const usuario = await this.usuariosService.findById(encontrado.id);
    return { token: this.generarToken(usuario!), usuario };
  }

  generarToken(usuario: { id: string; nombreUsuario: string; perfil: string }) {
    return jwt.sign(
      { sub: usuario.id, nombreUsuario: usuario.nombreUsuario, perfil: usuario.perfil },
      obtenerSecretoJwt(),
      { expiresIn: DURACION_TOKEN_SEGUNDOS },
    );
  }
}
