import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CampoInput } from '../campo-input/campo-input';
import { IPublicacion } from '../../interfaces/publicacion';
import { Modal } from '../../services/modal.service';
import { ServicioPublicaciones } from '../../services/publicaciones.service';

const TAMANIO_MAXIMO_IMAGEN = 2 * 1024 * 1024; // 2 MB, igual que el back

/** Formulario para crear una publicación: título, mensaje e imagen opcional. */
@Component({
  imports: [ReactiveFormsModule, CampoInput],
  selector: 'app-nueva-publicacion',
  styleUrl: './nueva-publicacion.css',
  templateUrl: './nueva-publicacion.html',
})
export class NuevaPublicacion {
  private fb = inject(FormBuilder).nonNullable;
  private servicio = inject(ServicioPublicaciones);
  private modalS = inject(Modal);

  /** Avisa al padre que se creó una publicación */
  creada = output<IPublicacion>();

  abierto = signal(false);
  enviando = signal(false);
  imagen = signal<File | null>(null);
  vistaPrevia = signal('');
  errorImagen = signal('');

  formulario = this.fb.group({
    titulo: ['', [Validators.required, Validators.maxLength(100)]],
    mensaje: ['', [Validators.required, Validators.maxLength(1000)]],
  });

  seleccionarImagen(evento: Event) {
    const input = evento.target as HTMLInputElement;
    const archivo = input.files?.[0];
    if (!archivo) return;

    if (!archivo.type.startsWith('image/')) {
      this.errorImagen.set('El archivo seleccionado no es una imagen');
    } else if (archivo.size > TAMANIO_MAXIMO_IMAGEN) {
      this.errorImagen.set('La imagen no puede pesar más de 2 MB');
    } else {
      this.errorImagen.set('');
      this.imagen.set(archivo);
      const lector = new FileReader();
      lector.onload = () => this.vistaPrevia.set(lector.result as string);
      lector.readAsDataURL(archivo);
    }
    input.value = ''; // permite volver a elegir el mismo archivo
  }

  quitarImagen() {
    this.imagen.set(null);
    this.vistaPrevia.set('');
    this.errorImagen.set('');
  }

  publicar() {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    const datos = new FormData();
    datos.append('titulo', this.formulario.controls.titulo.value);
    datos.append('mensaje', this.formulario.controls.mensaje.value);
    const imagen = this.imagen();
    if (imagen) datos.append('imagen', imagen);

    this.enviando.set(true);
    this.servicio.crear(datos).subscribe({
      next: (publicacion) => {
        this.enviando.set(false);
        this.formulario.reset();
        this.quitarImagen();
        this.abierto.set(false);
        this.modalS.exito('¡Publicado!', 'Tu publicación ya está visible para todos.');
        this.creada.emit(publicacion);
      },
      error: (err: HttpErrorResponse) => {
        this.enviando.set(false);
        this.modalS.errorHttp('No se pudo publicar', err);
      },
    });
  }
}
