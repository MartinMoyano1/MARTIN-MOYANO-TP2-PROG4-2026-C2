import { HttpClient } from '@angular/common/http';
import { inject, Service, signal } from '@angular/core';
import { Router } from '@angular/router';
import { tap } from 'rxjs';
import { environment } from '../../environments/environment';
import IUsuario, { RespuestaAuth } from '../interfaces/usuario';
import { Modal } from './modal.service';

@Service()
export class Auth {
  private http = inject(HttpClient);
  private router = inject(Router);
  private modalS = inject(Modal);

  /** Usuario logueado (null si no hay sesión). Al ser un signal, la UI se actualiza sola. */
  usuarioActual = signal<IUsuario | null>(this.leerUsuarioGuardado());

  registro(datos: FormData) {
    return this.http
      .post<RespuestaAuth>(`${environment.API_URL}/auth/registro`, datos)
      .pipe(tap((respuesta) => this.guardarSesion(respuesta)));
  }

  login(identificador: string, contrasena: string) {
    return this.http
      .post<RespuestaAuth>(`${environment.API_URL}/auth/login`, { identificador, contrasena })
      .pipe(tap((respuesta) => this.guardarSesion(respuesta)));
  }

  cerrarSesion() {
    this.limpiarSesion();
    this.router.navigateByUrl('/auth/login');
  }

  /** Lo llama el interceptor cuando el back responde 401. */
  sesionVencida() {
    if (!this.usuarioActual()) return;
    this.limpiarSesion();
    this.modalS.info('Tu sesión expiró', 'Por seguridad, volvé a iniciar sesión.', () =>
      this.router.navigateByUrl('/auth/login'),
    );
  }

  private guardarSesion({ token, usuario }: RespuestaAuth) {
    localStorage.setItem('token', token);
    localStorage.setItem('usuario', JSON.stringify(usuario));
    this.usuarioActual.set(usuario);
  }

  private limpiarSesion() {
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
    this.usuarioActual.set(null);
  }

  private leerUsuarioGuardado(): IUsuario | null {
    try {
      return JSON.parse(localStorage.getItem('usuario') ?? 'null');
    } catch {
      return null;
    }
  }
}
