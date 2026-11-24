import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import type { PayloadToken } from './usuario-actual.decorator.js';

/**
 * Deja pasar solo a los administradores (Sprint 4).
 * Va SIEMPRE después del TokenGuard: @UseGuards(TokenGuard, AdminGuard),
 * porque usa el usuario que el TokenGuard dejó en la request.
 */
@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const usuario: PayloadToken | undefined = context.switchToHttp().getRequest().usuario;

    if (usuario?.perfil !== 'administrador') {
      throw new ForbiddenException('Solo un administrador puede realizar esta acción');
    }
    return true;
  }
}
