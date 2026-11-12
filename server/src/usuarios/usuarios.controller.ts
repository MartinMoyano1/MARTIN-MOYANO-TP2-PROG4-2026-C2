import { Controller, Get, NotFoundException, UseGuards } from '@nestjs/common';
import { UsuariosService } from './usuarios.service.js';
import { TokenGuard } from '../auth/token/token.guard.js';
import { UsuarioActual } from '../auth/usuario-actual.decorator.js';
import type { PayloadToken } from '../auth/usuario-actual.decorator.js';

@Controller('usuarios')
@UseGuards(TokenGuard)
export class UsuariosController {
  constructor(private readonly usuariosService: UsuariosService) {}

  @Get('me')
  async me(@UsuarioActual() usuario: PayloadToken) {
    const encontrado = await this.usuariosService.findById(usuario.sub);
    if (!encontrado) throw new NotFoundException('Usuario no encontrado');
    return encontrado;
  }
}
