import { HttpErrorResponse } from '@angular/common/http';
import { DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin, map, of, switchMap } from 'rxjs';
import { Publicacion } from '../../components/publicacion/publicacion';
import { EditarPerfil } from '../../components/editar-perfil/editar-perfil';
import IUsuario from '../../interfaces/usuario';
import { IComentario, IPublicacion } from '../../interfaces/publicacion';
import { Auth } from '../../services/auth.service';
import { ServicioPublicaciones } from '../../services/publicaciones.service';

interface PublicacionConComentarios {
  publicacion: IPublicacion;
  comentarios: IComentario[];
  totalComentarios: number;
}

@Component({
  imports: [RouterLink, DatePipe, Publicacion, EditarPerfil],
  selector: 'app-mi-perfil',
  styleUrl: './mi-perfil.css',
  templateUrl: './mi-perfil.html',
})
export class MiPerfil implements OnInit {
  authS = inject(Auth);
  private servicio = inject(ServicioPublicaciones);

  editando = signal(false);
  ultimas = signal<PublicacionConComentarios[]>([]);
  cargando = signal(false);
  error = signal('');

  ngOnInit() {
    this.cargarUltimas();
  }

  /** Al guardar el perfil: se actualizan los datos de la sesión y se recargan las publicaciones (nombre y foto nuevos). */
  alGuardar(usuario: IUsuario) {
    this.authS.actualizarUsuario(usuario);
    this.editando.set(false);
    this.cargarUltimas();
  }

  /**
   * 1. Pide mis últimas 3 publicaciones.
   * 2. Por cada una pide sus comentarios (en paralelo, con forkJoin).
   * 3. Junta todo en una lista.
   */
  cargarUltimas() {
    const usuario = this.authS.usuarioActual();
    if (!usuario) return;

    this.cargando.set(true);
    this.error.set('');

    this.servicio
      .listar({ usuario: usuario._id, orden: 'fecha', limit: 3 })
      .pipe(
        switchMap(({ publicaciones }) =>
          publicaciones.length === 0
            ? of([])
            : forkJoin(
                publicaciones.map((publicacion) =>
                  this.servicio.comentarios(publicacion._id, 0, 5).pipe(
                    map(({ comentarios, total }) => ({
                      publicacion,
                      comentarios,
                      totalComentarios: total,
                    })),
                  ),
                ),
              ),
        ),
      )
      .subscribe({
        next: (resultado) => {
          this.ultimas.set(resultado);
          this.cargando.set(false);
        },
        error: (err: HttpErrorResponse) => {
          this.cargando.set(false);
          this.error.set(
            err.status === 0
              ? 'No se pudo conectar con el servidor.'
              : 'No pudimos cargar tus publicaciones.',
          );
        },
      });
  }
}
