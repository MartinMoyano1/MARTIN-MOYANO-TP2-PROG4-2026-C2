import { HttpErrorResponse } from '@angular/common/http';
import { DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal, viewChild } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import IUsuario from '../../../interfaces/usuario';
import { FormularioUsuario } from '../../../components/formulario-usuario/formulario-usuario';
import { Auth } from '../../../services/auth.service';
import { Modal } from '../../../services/modal.service';
import { ServicioUsuarios } from '../../../services/usuarios.service';
import { NombreCompletoPipe } from '../../../pipes/nombre-completo-pipe';
import { PluralPipe } from '../../../pipes/plural-pipe';
import { ImagenRespaldo } from '../../../directives/imagen-respaldo';

/**
 * Sprint 4 - Dashboard/usuarios (solo administradores):
 * listado, alta con perfil a elección y alta/baja lógica (habilitar / deshabilitar).
 */
@Component({
  imports: [
    RouterLink,
    RouterLinkActive,
    DatePipe,
    FormularioUsuario,
    NombreCompletoPipe,
    PluralPipe,
    ImagenRespaldo,
  ],
  selector: 'app-usuarios',
  styleUrl: './usuarios.css',
  templateUrl: './usuarios.html',
})
export class Usuarios implements OnInit {
  private servicio = inject(ServicioUsuarios);
  private modalS = inject(Modal);
  private authS = inject(Auth);

  private formulario = viewChild(FormularioUsuario);

  usuarios = signal<IUsuario[]>([]);
  cargando = signal(false);
  error = signal('');
  mostrarFormulario = signal(false);
  creando = signal(false);

  miId = computed(() => this.authS.usuarioActual()?._id);
  habilitados = computed(() => this.usuarios().filter((u) => u.habilitado).length);

  ngOnInit() {
    this.cargar();
  }

  cargar() {
    this.cargando.set(true);
    this.error.set('');
    this.servicio.listar().subscribe({
      next: (usuarios) => {
        this.usuarios.set(usuarios);
        this.cargando.set(false);
      },
      error: () => {
        this.cargando.set(false);
        this.error.set('No pudimos cargar los usuarios.');
      },
    });
  }

  crear(formData: FormData) {
    this.creando.set(true);
    this.servicio.crear(formData).subscribe({
      next: (usuario) => {
        this.creando.set(false);
        this.usuarios.update((lista) => [usuario, ...lista]);
        this.formulario()?.reiniciar();
        this.mostrarFormulario.set(false);
        this.modalS.exito(
          'Usuario creado',
          `@${usuario.nombreUsuario} fue creado con perfil "${usuario.perfil}".`,
        );
      },
      error: (err: HttpErrorResponse) => {
        this.creando.set(false);
        this.modalS.errorHttp('No se pudo crear el usuario', err);
      },
    });
  }

  /** Alta o baja lógica, con confirmación previa. */
  cambiarEstado(usuario: IUsuario) {
    const deshabilitar = usuario.habilitado;
    this.modalS.confirmar(
      deshabilitar ? '¿Deshabilitar usuario?' : '¿Habilitar usuario?',
      deshabilitar
        ? `@${usuario.nombreUsuario} no podrá ingresar a la aplicación hasta que lo vuelvas a habilitar.`
        : `@${usuario.nombreUsuario} podrá volver a ingresar a la aplicación.`,
      () => {
        const peticion = deshabilitar
          ? this.servicio.deshabilitar(usuario._id)
          : this.servicio.habilitar(usuario._id);

        peticion.subscribe({
          next: (actualizado) => {
            this.usuarios.update((lista) =>
              lista.map((u) => (u._id === actualizado._id ? actualizado : u)),
            );
            this.modalS.exito(
              deshabilitar ? 'Usuario deshabilitado' : 'Usuario habilitado',
              `Se actualizó el estado de @${actualizado.nombreUsuario}.`,
            );
          },
          error: (err: HttpErrorResponse) => this.modalS.errorHttp('No se pudo actualizar', err),
        });
      },
      deshabilitar ? 'Deshabilitar' : 'Habilitar',
    );
  }
}
