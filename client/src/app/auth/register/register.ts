import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CampoInput } from '../../components/campo-input/campo-input';
import { Auth } from '../../services/auth.service';
import { Modal } from '../../services/modal.service';
import { MENSAJE_CONTRASENA, REGEX_CONTRASENA } from '../login/login';

const TAMANIO_MAXIMO_IMAGEN = 2 * 1024 * 1024; // 2 MB (mismo límite que el back)

@Component({
  imports: [ReactiveFormsModule, RouterLink, CampoInput],
  selector: 'app-register',
  styleUrl: './register.css',
  templateUrl: './register.html',
})
export class Register {
  private fb = inject(FormBuilder).nonNullable;
  private authS = inject(Auth);
  private modalS = inject(Modal);
  private router = inject(Router);

  mensajeContrasena = MENSAJE_CONTRASENA;
  cargando = signal(false);

  // Imagen de perfil (input file)
  imagen = signal<File | null>(null);
  vistaPrevia = signal('assets/default-avatar.png');
  errorImagen = signal('');

  formulario = this.fb.group({
    nombre: ['', [Validators.required, Validators.maxLength(40)]],
    apellido: ['', [Validators.required, Validators.maxLength(40)]],
    correo: ['', [Validators.required, Validators.email]],
    nombreUsuario: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(30)]],
    contrasena: [
      '',
      [Validators.required, Validators.minLength(8), Validators.pattern(REGEX_CONTRASENA)],
    ],
    repetirContrasena: ['', [Validators.required, this.coincideConContrasena]],
    fechaNacimiento: ['', [Validators.required, this.noEsFutura]],
    descripcion: ['', [Validators.required, Validators.maxLength(300)]],
  });

  constructor() {
    // Si cambia la contraseña, hay que volver a validar "repetir contraseña"
    this.formulario.controls.contrasena.valueChanges.subscribe(() =>
      this.formulario.controls.repetirContrasena.updateValueAndValidity(),
    );
  }

  coincideConContrasena(control: AbstractControl): ValidationErrors | null {
    const contrasena = control.parent?.get('contrasena')?.value;
    return control.value === contrasena ? null : { noCoincide: true };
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
      this.imagen.set(null);
      return;
    }
    if (archivo.size > TAMANIO_MAXIMO_IMAGEN) {
      this.errorImagen.set('La imagen no puede pesar más de 2 MB');
      this.imagen.set(null);
      return;
    }

    this.errorImagen.set('');
    this.imagen.set(archivo);

    const lector = new FileReader();
    lector.onload = () => this.vistaPrevia.set(lector.result as string);
    lector.readAsDataURL(archivo);
  }

  registrar() {
    if (!this.imagen() && !this.errorImagen()) {
      this.errorImagen.set('La foto de perfil es obligatoria');
    }

    if (this.formulario.invalid || !this.imagen()) {
      this.formulario.markAllAsTouched();
      return;
    }

    const { repetirContrasena, ...datos } = this.formulario.getRawValue();

    const formData = new FormData();
    Object.entries(datos).forEach(([clave, valor]) => formData.append(clave, valor));
    formData.append('imagenPerfil', this.imagen()!);

    this.cargando.set(true);

    this.authS.registro(formData).subscribe({
      next: ({ usuario }) => {
        this.cargando.set(false);
        this.modalS.exito('¡Registro exitoso!', `Bienvenido ${usuario.nombre}, tu cuenta fue creada.`, () =>
          this.router.navigateByUrl('/publicaciones'),
        );
      },
      error: (err: HttpErrorResponse) => {
        this.cargando.set(false);
        this.modalS.errorHttp('No pudimos crear tu cuenta', err);
      },
    });
  }
}
