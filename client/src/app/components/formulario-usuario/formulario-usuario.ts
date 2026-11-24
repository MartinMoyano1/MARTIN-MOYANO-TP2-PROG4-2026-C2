import { Component, inject, input, output, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { CampoInput } from '../campo-input/campo-input';
import { MENSAJE_CONTRASENA, REGEX_CONTRASENA } from '../../auth/login/login';

const TAMANIO_MAXIMO_IMAGEN = 2 * 1024 * 1024; // 2 MB (mismo límite que el back)
const AVATAR_POR_DEFECTO = 'assets/default-avatar.png';

/**
 * Formulario de alta de usuario. Se usa en dos lugares:
 *  - Registro (cualquiera se registra como "usuario").
 *  - Dashboard de usuarios (Sprint 4): con [conPerfil]="true" aparecen dos radio buttons
 *    para elegir si el nuevo usuario es "usuario" o "administrador".
 * Cuando es válido emite (enviar) con un FormData listo para mandar al back.
 */
@Component({
  imports: [ReactiveFormsModule, CampoInput],
  selector: 'app-formulario-usuario',
  styleUrl: './formulario-usuario.css',
  templateUrl: './formulario-usuario.html',
})
export class FormularioUsuario {
  private fb = inject(FormBuilder).nonNullable;

  conPerfil = input(false);
  textoBoton = input('Registrarme');
  textoEnviando = input('Creando cuenta...');
  enviando = input(false);

  enviar = output<FormData>();

  mensajeContrasena = MENSAJE_CONTRASENA;

  // Imagen de perfil (input file)
  imagen = signal<File | null>(null);
  vistaPrevia = signal(AVATAR_POR_DEFECTO);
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
    perfil: ['usuario' as 'usuario' | 'administrador'],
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

  enviarFormulario() {
    if (!this.imagen() && !this.errorImagen()) {
      this.errorImagen.set('La foto de perfil es obligatoria');
    }

    if (this.formulario.invalid || !this.imagen()) {
      this.formulario.markAllAsTouched();
      return;
    }

    const { repetirContrasena, perfil, ...datos } = this.formulario.getRawValue();

    const formData = new FormData();
    Object.entries(datos).forEach(([clave, valor]) => formData.append(clave, valor));
    if (this.conPerfil()) formData.append('perfil', perfil);
    formData.append('imagenPerfil', this.imagen()!);

    this.enviar.emit(formData);
  }

  /** Deja el formulario vacío (lo usa el dashboard después de crear un usuario). */
  reiniciar() {
    this.formulario.reset();
    this.imagen.set(null);
    this.vistaPrevia.set(AVATAR_POR_DEFECTO);
    this.errorImagen.set('');
  }
}
