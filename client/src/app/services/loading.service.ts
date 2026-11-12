import { computed, Service, signal } from '@angular/core';

/**
 * Indicador de carga global (como el servicio Loading de la clase 9).
 * El interceptor suma 1 cuando sale un pedido y resta 1 cuando termina.
 * Se cuenta (en vez de usar true/false) porque pueden salir varios pedidos
 * a la vez: en Mi perfil salen 4 juntos y la barra debe seguir hasta el último.
 */
@Service()
export class Loading {
  private pendientes = signal(0);
  private temporizador?: ReturnType<typeof setTimeout>;

  cargando = computed(() => this.pendientes() > 0);

  /** true si un pedido tarda más de 4 s (el plan gratis de Render "duerme" el back) */
  lento = signal(false);

  empezo() {
    if (this.pendientes() === 0) {
      this.temporizador = setTimeout(() => this.lento.set(true), 4000);
    }
    this.pendientes.update((n) => n + 1);
  }

  termino() {
    this.pendientes.update((n) => Math.max(0, n - 1));
    if (this.pendientes() === 0) {
      clearTimeout(this.temporizador);
      this.lento.set(false);
    }
  }
}
