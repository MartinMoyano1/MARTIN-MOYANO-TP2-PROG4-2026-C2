import { afterRenderEffect, Component, ElementRef, input, OnDestroy, viewChild } from '@angular/core';
import { Chart, ChartType, registerables } from 'chart.js';

Chart.register(...registerables);

const COLORES = ['#4b5a2a', '#b98a1b', '#5b7083', '#a4462e', '#8fa36b', '#c9b27c', '#3f7f7a', '#7a5c7e', '#2f3527', '#d0a650'];
const TEXTO = '#4a5142';
const GRILLA = 'rgba(30, 34, 25, 0.08)';

/**
 * Gráfico reutilizable hecho con Chart.js (Sprint 4).
 * Recibe el tipo (barras, líneas, torta...), las etiquetas y los valores,
 * y se vuelve a dibujar solo cuando cambian (afterRenderEffect + signals).
 */
@Component({
  selector: 'app-grafico',
  template: `<div class="lienzo"><canvas #lienzo [attr.aria-label]="descripcion()" role="img"></canvas></div>`,
  styles: `
    .lienzo { position: relative; height: 320px; }
  `,
})
export class Grafico implements OnDestroy {
  tipo = input.required<ChartType>();
  etiquetas = input.required<string[]>();
  valores = input.required<number[]>();
  nombreSerie = input('Cantidad');
  descripcion = input('Gráfico');

  private lienzo = viewChild.required<ElementRef<HTMLCanvasElement>>('lienzo');
  private grafico?: Chart;

  constructor() {
    afterRenderEffect(() => {
      const tipo = this.tipo();
      const circular = tipo === 'pie' || tipo === 'doughnut';

      this.grafico?.destroy();
      this.grafico = new Chart(this.lienzo().nativeElement, {
        type: tipo,
        data: {
          labels: this.etiquetas(),
          datasets: [
            {
              label: this.nombreSerie(),
              data: this.valores(),
              backgroundColor: tipo === 'line' ? 'rgba(75, 90, 42, 0.12)' : COLORES,
              borderColor: circular ? '#ffffff' : tipo === 'line' ? COLORES[0] : 'transparent',
              borderWidth: 2,
              fill: tipo === 'line',
              tension: 0.3,
              borderRadius: tipo === 'bar' ? 3 : 0,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: circular, position: 'bottom', labels: { color: TEXTO } },
          },
          scales: circular
            ? {}
            : {
                x: { ticks: { color: TEXTO }, grid: { color: GRILLA } },
                y: { beginAtZero: true, ticks: { color: TEXTO, precision: 0 }, grid: { color: GRILLA } },
              },
        },
      });
    });
  }

  ngOnDestroy() {
    this.grafico?.destroy();
  }
}
