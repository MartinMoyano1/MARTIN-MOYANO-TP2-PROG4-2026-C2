import { afterRenderEffect, Component, ElementRef, input, OnDestroy, viewChild } from '@angular/core';
import { Chart, ChartType, registerables } from 'chart.js';

Chart.register(...registerables);

const COLORES = ['#45b85c', '#4fc3f7', '#ffb74d', '#e57373', '#ba68c8', '#aed581', '#90a4ae', '#f06292', '#4db6ac', '#fff176'];
const TEXTO = '#c5d1c5';
const GRILLA = 'rgba(255, 255, 255, 0.08)';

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
              backgroundColor: tipo === 'line' ? 'rgba(69, 184, 92, 0.2)' : COLORES,
              borderColor: circular ? '#121a12' : tipo === 'line' ? COLORES[0] : 'transparent',
              borderWidth: 2,
              fill: tipo === 'line',
              tension: 0.3,
              borderRadius: tipo === 'bar' ? 6 : 0,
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
