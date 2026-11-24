import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Grafico } from '../../../components/grafico/grafico';
import { SelectorRango } from '../../../components/selector-rango/selector-rango';
import { Rango } from '../../../interfaces/estadistica';
import { ServicioEstadisticas } from '../../../services/estadisticas.service';
import { PluralPipe } from '../../../pipes/plural-pipe';

/** Una serie de datos lista para un gráfico */
interface Serie {
  etiquetas: string[];
  valores: number[];
}

const VACIA: Serie = { etiquetas: [], valores: [] };

/**
 * Sprint 4 - Dashboard/estadísticas (solo administradores).
 * Tres gráficos de distinto tipo, cada uno con su propio lapso de tiempo:
 *  1. Barras: publicaciones por usuario.
 *  2. Líneas: comentarios por día.
 *  3. Torta (dona): comentarios por publicación.
 */
@Component({
  imports: [RouterLink, RouterLinkActive, Grafico, SelectorRango, PluralPipe],
  selector: 'app-estadisticas',
  styleUrl: './estadisticas.css',
  templateUrl: './estadisticas.html',
})
export class Estadisticas {
  private servicio = inject(ServicioEstadisticas);

  publicaciones = signal<Serie>(VACIA);
  comentariosDia = signal<Serie>(VACIA);
  comentariosPublicacion = signal<Serie>(VACIA);

  error = signal('');

  totalPublicaciones = computed(() => this.suma(this.publicaciones()));
  totalComentarios = computed(() => this.suma(this.comentariosDia()));
  totalComentariosPublicacion = computed(() => this.suma(this.comentariosPublicacion()));

  cargarPublicaciones(rango: Rango) {
    this.servicio.publicacionesPorUsuario(rango).subscribe({
      next: ({ datos }) =>
        this.publicaciones.set({
          etiquetas: datos.map((d) => '@' + d.nombreUsuario),
          valores: datos.map((d) => d.cantidad),
        }),
      error: () => this.error.set('No se pudieron cargar las estadísticas.'),
    });
  }

  cargarComentariosPorDia(rango: Rango) {
    this.servicio.comentariosPorDia(rango).subscribe({
      next: ({ datos }) =>
        this.comentariosDia.set({
          // "2026-11-23" -> "23/11"
          etiquetas: datos.map((d) => d.dia.slice(8, 10) + '/' + d.dia.slice(5, 7)),
          valores: datos.map((d) => d.cantidad),
        }),
      error: () => this.error.set('No se pudieron cargar las estadísticas.'),
    });
  }

  cargarComentariosPorPublicacion(rango: Rango) {
    this.servicio.comentariosPorPublicacion(rango).subscribe({
      next: ({ datos }) => {
        // En la torta se muestran las 8 con más comentarios y el resto se agrupa en "Otras"
        const principales = datos.slice(0, 8);
        const otras = datos.slice(8).reduce((suma, d) => suma + d.cantidad, 0);
        this.comentariosPublicacion.set({
          etiquetas: [
            ...principales.map((d) => (d.titulo.length > 28 ? d.titulo.slice(0, 28) + '…' : d.titulo)),
            ...(otras ? ['Otras'] : []),
          ],
          valores: [...principales.map((d) => d.cantidad), ...(otras ? [otras] : [])],
        });
      },
      error: () => this.error.set('No se pudieron cargar las estadísticas.'),
    });
  }

  private suma(serie: Serie) {
    return serie.valores.reduce((a, b) => a + b, 0);
  }
}
