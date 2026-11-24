import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Auth } from '../services/auth.service';

/**
 * Sprint 3: solo se entra a la app estando logueado (como el guard de la clase 5).
 * Si todavía no se validó el token en esta visita, pasa primero por la
 * pantalla "cargando", que lo valida contra /auth/autorizar y después vuelve acá.
 */
export const logueadoGuard: CanActivateFn = (_route, state) => {
  const authS = inject(Auth);
  const router = inject(Router);

  if (authS.sesionVerificada()) return true;

  if (!authS.token) return router.parseUrl('/auth/login');

  return router.createUrlTree(['/cargando'], { queryParams: { volver: state.url } });
};
