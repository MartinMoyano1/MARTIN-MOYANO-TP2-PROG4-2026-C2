import { Component, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Rango } from '../../interfaces/estadistica';

/** Fecha local en formato AAAA-MM-DD (lo que usa <input type="date">). */
function fechaInput(fecha: Date) {
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${fecha.getFullYear()}-${mes}-${dia}`;
}

/**
 * Permite elegir el lapso de tiempo de un gráfico (Sprint 4).
 * Emite (cambio) con las fechas en ISO: desde las 00:00 hasta las 23:59 (hora local).
 */
@Component({
  imports: [FormsModule],
  selector: 'app-selector-rango',
  styleUrl: './selector-rango.css',
  templateUrl: './selector-rango.html',
})
export class SelectorRango implements OnInit {
  /** id único para los labels (hay varios selectores en la misma página) */
  idBase = input.required<string>();
  diasIniciales = input(30);

  cambio = output<Rango>();

  desde = signal('');
  hasta = signal('');
  error = signal('');

  ngOnInit() {
    this.ultimosDias(this.diasIniciales());
  }

  ultimosDias(dias: number) {
    const hoy = new Date();
    const inicio = new Date();
    inicio.setDate(hoy.getDate() - (dias - 1));
    this.desde.set(fechaInput(inicio));
    this.hasta.set(fechaInput(hoy));
    this.aplicar();
  }

  aplicar() {
    if (!this.desde() || !this.hasta()) {
      this.error.set('Elegí las dos fechas');
      return;
    }
    if (this.desde() > this.hasta()) {
      this.error.set('"Desde" no puede ser posterior a "Hasta"');
      return;
    }
    this.error.set('');
    this.cambio.emit({
      desde: new Date(`${this.desde()}T00:00:00`).toISOString(),
      hasta: new Date(`${this.hasta()}T23:59:59.999`).toISOString(),
    });
  }
}
