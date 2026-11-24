import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SwUpdate } from '@angular/service-worker';
import { filter } from 'rxjs';
import { Navbar } from './components/navbar/navbar';
import { ModalGlobal } from './components/modal-global/modal-global';
import { Loading } from './services/loading.service';
import { Modal } from './services/modal.service';

@Component({
  imports: [RouterOutlet, Navbar, ModalGlobal],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected loadingS = inject(Loading);
  private modalS = inject(Modal);

  constructor() {
    // PWA: el service worker guarda la app en el navegador. Cuando se publica
    // una versión nueva, avisa y recarga para usarla.
    const swUpdate = inject(SwUpdate);
    if (swUpdate.isEnabled) {
      swUpdate.versionUpdates
        .pipe(filter((evento) => evento.type === 'VERSION_READY'))
        .subscribe(() =>
          this.modalS.info('Nueva versión disponible', 'Se va a recargar la aplicación.', () =>
            document.location.reload(),
          ),
        );
    }
  }
}
