import { HttpClient } from '@angular/common/http';
import { computed, inject, Service, signal } from '@angular/core';
import { Router } from '@angular/router';
import { tap } from 'rxjs';
import { environment } from '../../environments/environment';
import IUsuario, { PayloadToken, RespuestaAuth } from '../interfaces/usuario';
import { Modal } from './modal.service';

const CINCO_MINUTOS = 5 * 60 * 1000;

@Service()
export class Auth {
  private http = inject(HttpClient);
  private router = inject(Router);
  private modalS = inject(Modal);

  /** Usuario logueado (null si no hay sesión). Al ser un signal, la UI se actualiza sola. */
  usuarioActual = signal<IUsuario | null>(this.leerUsuarioGuardado());

  /** Datos del token (id, perfil y vencimiento). */
  payload = signal<PayloadToken | null>(this.leerPayload(localStorage.getItem('token')));

  /** true cuando el token ya se validó contra el back en esta visita (pantalla "cargando"). */
  sesionVerificada = signal(false);

  /** El perfil se toma del token: es lo mismo que mira el back para dar permisos. */
  esAdmin = computed(() => this.payload()?.perfil === 'administrador');

  /**
   * Momento (en ms, reloj de esta compu) en que vence el token. Se calcula con la
   * duración del token (exp - iat = 15 minutos) contada desde que llegó, así no
   * importa si el reloj de la compu y el del servidor no coinciden.
   */
  vence = signal(Number(localStorage.getItem('vence') ?? 0));

  private temporizadorAviso?: ReturnType<typeof setTimeout>;
  private temporizadorVencimiento?: ReturnType<typeof setTimeout>;

  get token() {
    return localStorage.getItem('token');
  }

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

  /** Sprint 3: valida el token guardado contra POST /auth/autorizar (pantalla cargando). */
  autorizar() {
    return this.http
      .post<{ usuario: IUsuario }>(`${environment.API_URL}/auth/autorizar`, {})
      .pipe(
        tap(({ usuario }) => {
          localStorage.setItem('usuario', JSON.stringify(usuario));
          this.usuarioActual.set(usuario);
          this.sesionVerificada.set(true);
          this.programarAvisoDeSesion();
        }),
      );
  }

  /** Sprint 3: pide un token nuevo (15 minutos más) con POST /auth/refrescar. */
  refrescar() {
    return this.http
      .post<{ token: string }>(`${environment.API_URL}/auth/refrescar`, {})
      .pipe(tap(({ token }) => this.guardarToken(token)));
  }

  /** Después de editar el perfil: actualiza los datos guardados (navbar, Mi perfil...). */
  actualizarUsuario(usuario: IUsuario) {
    localStorage.setItem('usuario', JSON.stringify(usuario));
    this.usuarioActual.set(usuario);
  }

  cerrarSesion() {
    this.limpiarSesion();
    this.router.navigateByUrl('/auth/login');
  }

  /** Lo llama el interceptor cuando el back responde 401, o el temporizador al vencer. */
  sesionVencida() {
    if (!this.usuarioActual()) return;
    this.limpiarSesion();
    this.modalS.info('Tu sesión expiró', 'Por seguridad, volvé a iniciar sesión.');
    this.router.navigateByUrl('/auth/login');
  }

  /**
   * Sprint 3: al iniciar sesión arranca un contador. Como el token dura 15 minutos,
   * a los 10 (cuando faltan 5) aparece un modal que pregunta si se quiere extender.
   * Se calcula con el vencimiento real del token, así también funciona al recargar la página.
   */
  private programarAvisoDeSesion() {
    this.cancelarTemporizadores();
    const restante = this.vence() - Date.now();
    if (restante <= 0) return;

    this.temporizadorAviso = setTimeout(
      () => this.preguntarSiExtender(),
      Math.max(0, restante - CINCO_MINUTOS),
    );
    this.temporizadorVencimiento = setTimeout(() => this.sesionVencida(), restante);
  }

  private preguntarSiExtender() {
    this.modalS.confirmar(
      'Tu sesión está por vencer',
      'Quedan 5 minutos de sesión. ¿Querés extenderla?',
      () =>
        this.refrescar().subscribe({
          next: () => this.modalS.exito('Sesión extendida', 'Tenés 15 minutos más de sesión.'),
          error: () => this.sesionVencida(),
        }),
      'Extender sesión',
    );
  }

  private guardarSesion({ token, usuario }: RespuestaAuth) {
    localStorage.setItem('usuario', JSON.stringify(usuario));
    this.usuarioActual.set(usuario);
    this.sesionVerificada.set(true);
    this.guardarToken(token);
  }

  private guardarToken(token: string) {
    const payload = this.leerPayload(token);
    const vence = Date.now() + ((payload?.exp ?? 0) - (payload?.iat ?? 0)) * 1000;
    localStorage.setItem('token', token);
    localStorage.setItem('vence', String(vence));
    this.payload.set(payload);
    this.vence.set(vence);
    this.programarAvisoDeSesion();
  }

  private limpiarSesion() {
    this.cancelarTemporizadores();
    localStorage.removeItem('token');
    localStorage.removeItem('vence');
    localStorage.removeItem('usuario');
    this.usuarioActual.set(null);
    this.payload.set(null);
    this.sesionVerificada.set(false);
  }

  private cancelarTemporizadores() {
    clearTimeout(this.temporizadorAviso);
    clearTimeout(this.temporizadorVencimiento);
  }

  private leerUsuarioGuardado(): IUsuario | null {
    try {
      return JSON.parse(localStorage.getItem('usuario') ?? 'null');
    } catch {
      return null;
    }
  }

  /** El JWT es header.payload.firma: el payload es JSON en base64 (se puede leer, no modificar). */
  private leerPayload(token: string | null): PayloadToken | null {
    if (!token) return null;
    try {
      const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      return JSON.parse(atob(base64));
    } catch {
      return null;
    }
  }
}
