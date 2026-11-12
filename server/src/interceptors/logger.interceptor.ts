import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { Observable, tap } from 'rxjs';

/**
 * Interceptor global (como el de la clase 16): se ejecuta antes y después
 * de cada ruta y escribe en la consola qué se pidió, cómo salió y cuánto tardó.
 * Ej: "POST /auth/login -> 200 (85ms)"
 */
@Injectable()
export class LoggerInterceptor implements NestInterceptor {
  private logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req: Request = context.switchToHttp().getRequest();
    const inicio = Date.now(); // ANTES del verbo

    return next.handle().pipe(
      tap({
        // DESPUÉS del verbo: salió bien
        next: () => {
          const res: Response = context.switchToHttp().getResponse();
          this.logger.log(`${req.method} ${req.originalUrl} -> ${res.statusCode} (${Date.now() - inicio}ms)`);
        },
        // DESPUÉS del verbo: hubo un error (400, 401, 404...)
        error: (err: { status?: number }) => {
          this.logger.warn(`${req.method} ${req.originalUrl} -> ${err.status ?? 500} (${Date.now() - inicio}ms)`);
        },
      }),
    );
  }
}
