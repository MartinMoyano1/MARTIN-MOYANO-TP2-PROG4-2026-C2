import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Publicacion } from '../../components/publicacion/publicacion';
import { NuevaPublicacion } from '../../components/nueva-publicacion/nueva-publicacion';
import { IPublicacion, Orden } from '../../interfaces/publicacion';
import { Auth } from '../../services/auth.service';
import { ServicioPublicaciones } from '../../services/publicaciones.service';

@Component({
  imports: [RouterLink, Publicacion, NuevaPublicacion],
  selector: 'app-publicaciones',
  styleUrl: './publicaciones.css',
  templateUrl: './publicaciones.html',
})
export class Publicaciones implements OnInit {
  authS = inject(Auth);
  private servicio = inject(ServicioPublicaciones);

  readonly POR_PAGINA = 5;

  orden = signal<Orden>('fecha'); // por defecto: más recientes primero
  pagina = signal(1);
  publicaciones = signal<IPublicacion[]>([]);
  total = signal(0);
  cargando = signal(false);
  error = signal('');

  totalPaginas = computed(() => Math.max(1, Math.ceil(this.total() / this.POR_PAGINA)));

  ngOnInit() {
    if (this.authS.usuarioActual()) this.cargar();
  }

  /** Pide al back la página actual con el orden elegido. */
  cargar() {
    this.cargando.set(true);
    this.error.set('');

    this.servicio
      .listar({
        orden: this.orden(),
        offset: (this.pagina() - 1) * this.POR_PAGINA, // cuántas saltear
        limit: this.POR_PAGINA, // cuántas traer
      })
      .subscribe({
        next: ({ publicaciones, total }) => {
          this.publicaciones.set(publicaciones);
          this.total.set(total);
          this.cargando.set(false);
        },
        error: (err: HttpErrorResponse) => {
          this.cargando.set(false);
          this.error.set(
            err.status === 0
              ? 'No se pudo conectar con el servidor.'
              : 'No pudimos cargar las publicaciones.',
          );
        },
      });
  }

  cambiarOrden(orden: Orden) {
    if (orden === this.orden()) return;
    this.orden.set(orden);
    this.pagina.set(1); // al cambiar el orden volvemos a la primera página
    this.cargar();
  }

  irAPagina(pagina: number) {
    if (pagina < 1 || pagina > this.totalPaginas()) return;
    this.pagina.set(pagina);
    this.cargar();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  alCrear() {
    // La nueva publicación es la más reciente: mostramos la primera página por fecha
    this.orden.set('fecha');
    this.pagina.set(1);
    this.cargar();
  }

  alEliminar() {
    // Si borramos la única publicación de la última página, retrocedemos una
    if (this.publicaciones().length === 1 && this.pagina() > 1) {
      this.pagina.update((p) => p - 1);
    }
    this.cargar();
  }
}
