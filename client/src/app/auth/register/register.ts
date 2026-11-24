import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormularioUsuario } from '../../components/formulario-usuario/formulario-usuario';
import { Auth } from '../../services/auth.service';
import { Modal } from '../../services/modal.service';

/** Registro: usa el formulario compartido y guarda el token que devuelve el back. */
@Component({
  imports: [RouterLink, FormularioUsuario],
  selector: 'app-register',
  styleUrl: './register.css',
  templateUrl: './register.html',
})
export class Register {
  private authS = inject(Auth);
  private modalS = inject(Modal);
  private router = inject(Router);

  cargando = signal(false);

  registrar(formData: FormData) {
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
