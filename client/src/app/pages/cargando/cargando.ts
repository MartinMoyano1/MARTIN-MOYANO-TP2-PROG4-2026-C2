import { Component, inject, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin, timer } from 'rxjs';
import { Auth } from '../../services/auth.service';

/**
 * Sprint 3 - Página cargando: es lo primero que se ve al abrir la app.
 * Valida el token guardado contra POST /auth/autorizar:
 *  - válido   -> va a publicaciones (o a la página que se quería abrir)
 *  - inválido -> va al login
 */
@Component({
  selector: 'app-cargando',
  styleUrl: './cargando.css',
  templateUrl: './cargando.html',
})
export class Cargando implements OnInit {
  private authS = inject(Auth);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  ngOnInit() {
    // Sin token no hay nada que validar
    if (!this.authS.token) {
      this.router.navigateByUrl('/auth/login', { replaceUrl: true });
      return;
    }

    // timer(800): el spinner se ve al menos un momento aunque el back responda rápido
    forkJoin([this.authS.autorizar(), timer(800)]).subscribe({
      next: () => this.router.navigateByUrl(this.destino(), { replaceUrl: true }),
      error: () => this.authS.cerrarSesion(),
    });
  }

  /** Si se llegó desde un guard, vuelve a la página pedida. Si no, a publicaciones. */
  private destino() {
    const volver = this.route.snapshot.queryParamMap.get('volver');
    return volver?.startsWith('/') && !volver.startsWith('/cargando') ? volver : '/publicaciones';
  }
}
