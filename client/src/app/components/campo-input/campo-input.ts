import { Component, computed, input } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { switchMap } from 'rxjs';

@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-campo-input',
  styleUrl: './campo-input.css',
  templateUrl: './campo-input.html',
})
export class CampoInput {
  /** id del <input> interno (se llama idCampo para no repetir el id en <app-campo-input>) */
  idCampo = input.required<string>();
  label = input.required<string>();
  control = input.required<FormControl>();
  type = input('text'); // text | email | password | date | textarea
  placeholder = input('');
  /** Mensaje a mostrar cuando falla el validador "pattern" */
  mensajePatron = input('El formato no es válido');

  // Se actualiza cada vez que el control cambia de valor, estado o "touched"
  private eventos = toSignal(toObservable(this.control).pipe(switchMap((c) => c.events)));

  mensajeError = computed(() => {
    this.eventos();
    const control = this.control();
    if (!control.invalid || !(control.touched || control.dirty)) return '';

    const errores = control.errors ?? {};
    if (errores['required']) return 'Este campo es obligatorio';
    if (errores['email']) return 'Ingresá un correo válido (ej: nombre@dominio.com)';
    if (errores['minlength']) {
      return `Debe tener al menos ${errores['minlength'].requiredLength} caracteres`;
    }
    if (errores['maxlength']) {
      return `No puede superar los ${errores['maxlength'].requiredLength} caracteres`;
    }
    if (errores['pattern']) return this.mensajePatron();
    if (errores['noCoincide']) return 'Las contraseñas no coinciden';
    if (errores['fechaFutura']) return 'La fecha no puede ser posterior a hoy';
    return 'El valor ingresado no es válido';
  });
}
