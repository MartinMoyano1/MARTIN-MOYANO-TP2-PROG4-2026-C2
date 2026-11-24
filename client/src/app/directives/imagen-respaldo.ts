import { Directive, ElementRef, inject, input } from '@angular/core';

/**
 * Directiva propia (Sprint 4), como la de la clase 8 pero escuchando el evento "error":
 * si una imagen no carga (link roto, Cloudinary caído), muestra una de respaldo.
 * Uso: <img [src]="usuario.imagenPerfil" appImagenRespaldo />
 */
@Directive({
  selector: 'img[appImagenRespaldo]',
  host: {
    '(error)': 'alFallar()',
  },
})
export class ImagenRespaldo {
  private el: ElementRef<HTMLImageElement> = inject(ElementRef);

  /** Imagen a usar si falla la original */
  appImagenRespaldo = input('assets/default-avatar.png');

  alFallar() {
    const respaldo = this.appImagenRespaldo() || 'assets/default-avatar.png';
    // Se evita un bucle infinito si también falla la imagen de respaldo
    if (!this.el.nativeElement.src.endsWith(respaldo)) {
      this.el.nativeElement.src = respaldo;
    }
  }
}
