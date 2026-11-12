import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Navbar } from './components/navbar/navbar';
import { ModalGlobal } from './components/modal-global/modal-global';
import { Loading } from './services/loading.service';

@Component({
  imports: [RouterOutlet, Navbar, ModalGlobal],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected loadingS = inject(Loading);
}
