import { Directive, effect, inject, TemplateRef, ViewContainerRef } from '@angular/core';
import { Auth } from '../services/auth.service';

/**
 * Directiva estructural propia (Sprint 4): muestra el contenido solo si el
 * usuario logueado es administrador. Funciona como un @if que ya sabe la condición.
 * Uso: <a *appSiAdmin routerLink="/dashboard">Dashboard</a>
 */
@Directive({
  selector: '[appSiAdmin]',
})
export class SiAdmin {
  private template = inject(TemplateRef);
  private contenedor = inject(ViewContainerRef);
  private authS = inject(Auth);
  private mostrando = false;

  constructor() {
    // effect: se vuelve a ejecutar cada vez que cambia el signal esAdmin (login / logout)
    effect(() => {
      const esAdmin = this.authS.esAdmin();
      if (esAdmin && !this.mostrando) {
        this.contenedor.createEmbeddedView(this.template);
        this.mostrando = true;
      } else if (!esAdmin && this.mostrando) {
        this.contenedor.clear();
        this.mostrando = false;
      }
    });
  }
}
