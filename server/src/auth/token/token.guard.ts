import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import jwt from 'jsonwebtoken';
import { obtenerSecretoJwt } from '../jwt.config.js';

@Injectable()
export class TokenGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req: Request = context.switchToHttp().getRequest();

    // Acepta "Authorization: Bearer TOKEN" o la cookie "token"
    const token =
      req.headers.authorization?.replace('Bearer ', '') || req.cookies?.token;

    if (!token) throw new UnauthorizedException('Token no proporcionado');

    try {
      (req as any).usuario = jwt.verify(token, obtenerSecretoJwt());
      return true;
    } catch {
      throw new UnauthorizedException('Token no válido o vencido');
    }
  }
}
