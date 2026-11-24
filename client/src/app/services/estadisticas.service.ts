import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { environment } from '../../environments/environment';
import {
  ComentariosPorDia,
  ComentariosPorPublicacion,
  PublicacionesPorUsuario,
  Rango,
} from '../interfaces/estadistica';

const URL = `${environment.API_URL}/estadisticas`;

/** Datos de los gráficos del dashboard (Sprint 4). Cada uno recibe su lapso de tiempo. */
@Service()
export class ServicioEstadisticas {
  private http = inject(HttpClient);

  publicacionesPorUsuario(rango: Rango) {
    return this.http.get<PublicacionesPorUsuario>(`${URL}/publicaciones-por-usuario`, { params: { ...rango } });
  }

  comentariosPorDia(rango: Rango) {
    return this.http.get<ComentariosPorDia>(`${URL}/comentarios-por-dia`, { params: { ...rango } });
  }

  comentariosPorPublicacion(rango: Rango) {
    return this.http.get<ComentariosPorPublicacion>(`${URL}/comentarios-por-publicacion`, {
      params: { ...rango },
    });
  }
}
