import { HttpErrorResponse } from '@angular/common/http';
import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, linkedSignal, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IPublicacion } from '../../interfaces/publicacion';
import { Auth } from '../../services/auth.service';
import { Modal } from '../../services/modal.service';
import { ServicioPublicaciones } from '../../services/publicaciones.service';
import { NombreCompletoPipe } from '../../pipes/nombre-completo-pipe';
import { TiempoRelativoPipe } from '../../pipes/tiempo-relativo-pipe';
import { ImagenRespaldo } from '../../directives/imagen-respaldo';

/** Tarjeta de UNA publicación: autor, contenido, me gusta y eliminar. */
@Component({
  imports: [DatePipe, RouterLink, NombreCompletoPipe, TiempoRelativoPipe, ImagenRespaldo],
  selector: 'app-publicacion',
  styleUrl: './publicacion.css',
  templateUrl: './publicacion.html',
})
export class Publicacion {
  private authS = inject(Auth);
  private modalS = inject(Modal);
  private servicio = inject(ServicioPublicaciones);

  /** La publicación que recibe del componente padre */
  publicacion = input.required<IPublicacion>();

  /** true en la página de detalle: se muestra grande y sin el link "Ver comentarios" */
  detalle = input(false);

  /** Avisa al padre que se eliminó, para que recargue la lista */
  eliminada = output<string>();

  // Copia local editable: se reinicia si el padre manda otra publicación,
  // y la actualizamos con la respuesta del back al dar/quitar me gusta.
  datos = linkedSignal(() => this.publicacion());

  procesando = signal(false);

  private miId = computed(() => this.authS.usuarioActual()?._id);
  meGustaDado = computed(() => this.datos().meGusta.includes(this.miId() ?? ''));
  esMia = computed(() => this.datos().usuario._id === this.miId());

  /** Sprint 4: el autor o un administrador pueden darla de baja */
  puedeEliminar = computed(() => this.esMia() || this.authS.esAdmin());

  alternarMeGusta() {
    if (this.procesando()) return; // evita doble click
    this.procesando.set(true);

    const id = this.datos()._id;
    const peticion = this.meGustaDado()
      ? this.servicio.quitarMeGusta(id)
      : this.servicio.darMeGusta(id);

    peticion.subscribe({
      next: (actualizada) => {
        this.datos.set(actualizada);
        this.procesando.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.procesando.set(false);
        this.modalS.errorHttp('No se pudo actualizar el me gusta', err);
      },
    });
  }

  eliminar() {
    const mensaje = this.esMia()
      ? `"${this.datos().titulo}" dejará de estar visible para todos.`
      : `Vas a dar de baja "${this.datos().titulo}" de @${this.datos().usuario.nombreUsuario} como administrador. La publicación y sus comentarios dejarán de estar disponibles.`;

    this.modalS.confirmar(
      '¿Eliminar publicación?',
      mensaje,
      () => {
        this.servicio.eliminar(this.datos()._id).subscribe({
          next: () => {
            this.modalS.exito('Publicación eliminada', 'La publicación se eliminó correctamente.');
            this.eliminada.emit(this.datos()._id);
          },
          error: (err: HttpErrorResponse) => this.modalS.errorHttp('No se pudo eliminar', err),
        });
      },
      'Eliminar',
    );
  }
}
