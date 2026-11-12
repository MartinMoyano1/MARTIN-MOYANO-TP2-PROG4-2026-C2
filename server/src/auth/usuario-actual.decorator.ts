import { createParamDecorator, ExecutionContext } from '@nestjs/common';

/** Datos que guardamos dentro del token JWT (ver AuthService.generarToken). */
export interface PayloadToken {
  sub: string; // id del usuario
  nombreUsuario: string;
  perfil: 'usuario' | 'administrador';
}

/**
 * Devuelve el payload del token que dejó el TokenGuard en la request.
 * Uso: metodo(@UsuarioActual() usuario: PayloadToken)
 */
export const UsuarioActual = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): PayloadToken => ctx.switchToHttp().getRequest().usuario,
);
