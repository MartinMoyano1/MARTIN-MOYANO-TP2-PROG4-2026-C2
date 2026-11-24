import { AfterViewInit, Directive, ElementRef, inject } from '@angular/core';

/**
 * Directiva propia (Sprint 4): pone el cursor en el elemento apenas aparece.
 * Uso: <textarea appAutoFoco></textarea>  (al editar un comentario ya se puede escribir)
 */
@Directive({
  selector: '[appAutoFoco]',
})
export class AutoFoco implements AfterViewInit {
  private el: ElementRef<HTMLElement> = inject(ElementRef);

  ngAfterViewInit() {
    this.el.nativeElement.focus();
  }
}
