import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Auth } from '../services/auth.service';
import { Modal } from '../services/modal.service';

/**
 * Sprint 4: el dashboard solo está disponible para administradores.
 * Se usa junto con logueadoGuard: canActivate: [logueadoGuard, adminGuard].
 */
export const adminGuard: CanActivateFn = () => {
  const authS = inject(Auth);

  if (authS.esAdmin()) return true;

  inject(Modal).error('Acceso restringido', 'Esta sección es solo para administradores.');
  return inject(Router).parseUrl('/publicaciones');
};
