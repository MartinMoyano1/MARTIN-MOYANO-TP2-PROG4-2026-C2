import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, input, OnInit, output, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import IUsuario from '../../interfaces/usuario';
import { CampoInput } from '../campo-input/campo-input';
import { Modal } from '../../services/modal.service';
import { ServicioUsuarios } from '../../services/usuarios.service';
import { ImagenRespaldo } from '../../directives/imagen-respaldo';

const TAMANIO_MAXIMO_IMAGEN = 2 * 1024 * 1024; // 2 MB, igual que el back

/**
 * Formulario para editar mi perfil: nombre, apellido, fecha de nacimiento,
 * descripción y foto (opcional). El correo y el usuario no se editan.
 */
@Component({
  imports: [ReactiveFormsModule, CampoInput, ImagenRespaldo],
  selector: 'app-editar-perfil',
  styleUrl: './editar-perfil.css',
  templateUrl: './editar-perfil.html',
})
export class EditarPerfil implements OnInit {
  private fb = inject(FormBuilder).nonNullable;
  private servicio = inject(ServicioUsuarios);
  private modalS = inject(Modal);

  usuario = input.required<IUsuario>();

  guardado = output<IUsuario>();
  cancelado = output<void>();

  guardando = signal(false);
  imagen = signal<File | null>(null);
  vistaPrevia = signal('');
  errorImagen = signal('');

  formulario = this.fb.group({
    nombre: ['', [Validators.required, Validators.maxLength(40)]],
    apellido: ['', [Validators.required, Validators.maxLength(40)]],
    fechaNacimiento: ['', [Validators.required, this.noEsFutura]],
    descripcion: ['', [Validators.required, Validators.maxLength(300)]],
  });

  ngOnInit() {
    // Arranca con los datos actuales del usuario
    const u = this.usuario();
    this.formulario.setValue({
      nombre: u.nombre,
      apellido: u.apellido,
      fechaNacimiento: u.fechaNacimiento.slice(0, 10), // "2000-01-01T00:00..." -> "2000-01-01"
      descripcion: u.descripcion,
    });
    this.vistaPrevia.set(u.imagenPerfil);
  }

  noEsFutura(control: AbstractControl): ValidationErrors | null {
    if (!control.value) return null;
    return new Date(control.value) > new Date() ? { fechaFutura: true } : null;
  }

  seleccionarImagen(evento: Event) {
    const archivo = (evento.target as HTMLInputElement).files?.[0];
    if (!archivo) return;

    if (!archivo.type.startsWith('image/')) {
      this.errorImagen.set('El archivo seleccionado no es una imagen');
      return;
    }
    if (archivo.size > TAMANIO_MAXIMO_IMAGEN) {
      this.errorImagen.set('La imagen no puede pesar más de 2 MB');
      return;
    }

    this.errorImagen.set('');
    this.imagen.set(archivo);
    const lector = new FileReader();
    lector.onload = () => this.vistaPrevia.set(lector.result as string);
    lector.readAsDataURL(archivo);
  }

  guardar() {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    const datos = new FormData();
    Object.entries(this.formulario.getRawValue()).forEach(([clave, valor]) =>
      datos.append(clave, valor.trim()),
    );
    const imagen = this.imagen();
    if (imagen) datos.append('imagenPerfil', imagen);

    this.guardando.set(true);
    this.servicio.actualizarMiPerfil(datos).subscribe({
      next: (usuario) => {
        this.guardando.set(false);
        this.modalS.exito('Perfil actualizado', 'Tus datos se guardaron correctamente.');
        this.guardado.emit(usuario);
      },
      error: (err: HttpErrorResponse) => {
        this.guardando.set(false);
        this.modalS.errorHttp('No se pudo actualizar tu perfil', err);
      },
    });
  }
}
