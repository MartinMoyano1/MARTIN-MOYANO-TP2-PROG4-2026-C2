import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, finalize, throwError } from 'rxjs';
import { Auth } from '../services/auth.service';
import { Loading } from '../services/loading.service';

/**
 * Se ejecuta en TODAS las peticiones HTTP (clases 9 y 15):
 * 1. Agrega el token en el header Authorization y manda las cookies (credentials).
 * 2. Prende la barra de carga mientras la petición está en curso.
 * 3. Si el back responde 401 (token vencido o inválido), cierra la sesión.
 *    Se excluyen las rutas /auth, donde 401 significa "contraseña incorrecta".
 */
export const tokenInterceptor: HttpInterceptorFn = (req, next) => {
  const authS = inject(Auth);
  const loadingS = inject(Loading);
  const token = localStorage.getItem('token');

  // La req original NO se puede modificar: se clona con los cambios
  const clon = req.clone({
    headers: token ? req.headers.set('Authorization', 'Bearer ' + token) : req.headers,
    credentials: 'include',
  });

  loadingS.empezo();

  // next(clon) envía la petición (o la pasa al próximo interceptor, si hubiera)
  return next(clon).pipe(
    catchError((err: HttpErrorResponse) => {
      if (err.status === 401 && !req.url.includes('/auth/')) {
        authS.sesionVencida();
      }
      return throwError(() => err);
    }),
    finalize(() => loadingS.termino()), // termine bien o mal
  );
};
