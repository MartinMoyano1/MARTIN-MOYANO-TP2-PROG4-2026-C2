import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Publicacion } from '../../components/publicacion/publicacion';
import { IComentario, IPublicacion } from '../../interfaces/publicacion';
import { Auth } from '../../services/auth.service';
import { Modal } from '../../services/modal.service';
import { ServicioPublicaciones } from '../../services/publicaciones.service';
import { TiempoRelativoPipe } from '../../pipes/tiempo-relativo-pipe';
import { PluralPipe } from '../../pipes/plural-pipe';
import { NombreCompletoPipe } from '../../pipes/nombre-completo-pipe';
import { ImagenRespaldo } from '../../directives/imagen-respaldo';
import { AutoFoco } from '../../directives/auto-foco';

const COMENTARIOS_POR_CARGA = 5;

/**
 * Sprint 3 - Página publicación: la publicación en grande con sus comentarios.
 * Se pueden escribir comentarios, cargar más (sin perder los anteriores)
 * y editar los propios.
 */
@Component({
  imports: [
    RouterLink,
    ReactiveFormsModule,
    Publicacion,
    TiempoRelativoPipe,
    PluralPipe,
    NombreCompletoPipe,
    ImagenRespaldo,
    AutoFoco,
  ],
  selector: 'app-publicacion-detalle',
  styleUrl: './publicacion-detalle.css',
  templateUrl: './publicacion-detalle.html',
})
export class PublicacionDetalle implements OnInit {
  private servicio = inject(ServicioPublicaciones);
  private authS = inject(Auth);
  private modalS = inject(Modal);
  private router = inject(Router);

  /** El :id de la ruta llega como input (withComponentInputBinding en app.config) */
  id = input.required<string>();

  publicacion = signal<IPublicacion | null>(null);
  error = signal('');

  comentarios = signal<IComentario[]>([]);
  totalComentarios = signal(0);
  cargandoComentarios = signal(false);
  hayMas = computed(() => this.comentarios().length < this.totalComentarios());

  formulario = new FormGroup({
    mensaje: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(500)],
    }),
  });
  nuevoComentario = this.formulario.controls.mensaje;
  enviando = signal(false);

  // Edición de un comentario: cuál se está editando y su texto
  editandoId = signal<string | null>(null);
  textoEditado = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.maxLength(500)],
  });

  miId = computed(() => this.authS.usuarioActual()?._id);

  ngOnInit() {
    this.servicio.obtener(this.id()).subscribe({
      next: (publicacion) => {
        this.publicacion.set(publicacion);
        this.cargarMas();
      },
      error: (err: HttpErrorResponse) =>
        this.error.set(
          err.status === 404 || err.status === 400
            ? 'La publicación no existe o fue dada de baja.'
            : 'No pudimos cargar la publicación.',
        ),
    });
  }

  /** Trae los siguientes comentarios y los agrega abajo de los que ya se ven. */
  cargarMas() {
    this.cargandoComentarios.set(true);
    this.servicio
      .comentarios(this.id(), this.comentarios().length, COMENTARIOS_POR_CARGA)
      .subscribe({
        next: ({ comentarios, total }) => {
          this.comentarios.update((anteriores) => [...anteriores, ...comentarios]);
          this.totalComentarios.set(total);
          this.cargandoComentarios.set(false);
        },
        error: (err: HttpErrorResponse) => {
          this.cargandoComentarios.set(false);
          this.modalS.errorHttp('No se pudieron cargar los comentarios', err);
        },
      });
  }

  comentar() {
    if (this.nuevoComentario.invalid) {
      this.nuevoComentario.markAsTouched();
      return;
    }

    this.enviando.set(true);
    this.servicio.comentar(this.id(), this.nuevoComentario.value.trim()).subscribe({
      next: (comentario) => {
        // Los más recientes van primero: se agrega arriba
        this.comentarios.update((lista) => [comentario, ...lista]);
        this.totalComentarios.update((t) => t + 1);
        this.nuevoComentario.reset();
        this.enviando.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.enviando.set(false);
        this.modalS.errorHttp('No se pudo publicar el comentario', err);
      },
    });
  }

  empezarEdicion(comentario: IComentario) {
    this.editandoId.set(comentario._id);
    this.textoEditado.setValue(comentario.mensaje);
  }

  cancelarEdicion() {
    this.editandoId.set(null);
  }

  guardarEdicion(comentario: IComentario) {
    if (this.textoEditado.invalid) {
      this.textoEditado.markAsTouched();
      return;
    }

    this.servicio.editarComentario(comentario._id, this.textoEditado.value.trim()).subscribe({
      next: (editado) => {
        this.comentarios.update((lista) => lista.map((c) => (c._id === editado._id ? editado : c)));
        this.editandoId.set(null);
      },
      error: (err: HttpErrorResponse) => this.modalS.errorHttp('No se pudo editar el comentario', err),
    });
  }

  /** Si se elimina la publicación, se vuelve al listado. */
  alEliminar() {
    this.router.navigateByUrl('/publicaciones');
  }
}
