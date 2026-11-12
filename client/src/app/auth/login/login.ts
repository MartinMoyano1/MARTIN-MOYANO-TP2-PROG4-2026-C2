import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CampoInput } from '../../components/campo-input/campo-input';
import { Auth } from '../../services/auth.service';
import { Modal } from '../../services/modal.service';

export const REGEX_CONTRASENA = /^(?=.*[A-Z])(?=.*\d).+$/;
export const MENSAJE_CONTRASENA = 'Debe tener al menos una mayúscula y un número';

@Component({
  imports: [ReactiveFormsModule, RouterLink, CampoInput],
  selector: 'app-login',
  styleUrl: './login.css',
  templateUrl: './login.html',
})
export class Login {
  private fb = inject(FormBuilder).nonNullable;
  private authS = inject(Auth);
  private modalS = inject(Modal);
  private router = inject(Router);

  mensajeContrasena = MENSAJE_CONTRASENA;
  cargando = signal(false);

  formulario = this.fb.group({
    identificador: ['', [Validators.required]],
    contrasena: [
      '',
      [Validators.required, Validators.minLength(8), Validators.pattern(REGEX_CONTRASENA)],
    ],
  });

  ingresar() {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    const { identificador, contrasena } = this.formulario.getRawValue();
    this.cargando.set(true);

    this.authS.login(identificador, contrasena).subscribe({
      next: ({ usuario }) => {
        this.cargando.set(false);
        this.modalS.exito('¡Bienvenido!', `Hola ${usuario.nombre}, iniciaste sesión correctamente.`, () =>
          this.router.navigateByUrl('/publicaciones'),
        );
      },
      error: (err: HttpErrorResponse) => {
        this.cargando.set(false);
        this.modalS.errorHttp('No pudimos iniciar sesión', err);
      },
    });
  }
}
