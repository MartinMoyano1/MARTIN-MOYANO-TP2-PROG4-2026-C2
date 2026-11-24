import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Auth } from '../../services/auth.service';
import { SiAdmin } from '../../directives/si-admin';
import { ImagenRespaldo } from '../../directives/imagen-respaldo';

@Component({
  imports: [RouterLink, RouterLinkActive, SiAdmin, ImagenRespaldo],
  selector: 'app-navbar',
  styleUrl: './navbar.css',
  templateUrl: './navbar.html',
})
export class Navbar {
  authS = inject(Auth);

  // Reloj que avanza cada segundo para mostrar cuánto le queda a la sesión
  private ahora = signal(Date.now());

  /** Tiempo de sesión restante en formato mm:ss (el token dura 15 minutos) */
  restante = computed(() => {
    const ms = Math.max(0, this.authS.vence() - this.ahora());
    const minutos = Math.floor(ms / 60000);
    const segundos = Math.floor((ms % 60000) / 1000);
    return `${minutos}:${String(segundos).padStart(2, '0')}`;
  });

  /** En los últimos 5 minutos el contador se pone en rojo */
  porVencer = computed(() => this.authS.vence() - this.ahora() < 5 * 60 * 1000);

  constructor() {
    const intervalo = setInterval(() => this.ahora.set(Date.now()), 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(intervalo));
  }
}
