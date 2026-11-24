import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { environment } from '../../environments/environment';
import {
  IComentario,
  IPublicacion,
  Orden,
  RespuestaComentarios,
  RespuestaPublicaciones,
} from '../interfaces/publicacion';

const URL = `${environment.API_URL}/publicaciones`;

@Service()
export class ServicioPublicaciones {
  private http = inject(HttpClient);

  listar(opciones: { orden?: Orden; offset?: number; limit?: number; usuario?: string }) {
    // HttpClient arma el query string: ?orden=fecha&offset=0&limit=5...
    const params: Record<string, string | number> = {};
    Object.entries(opciones).forEach(([clave, valor]) => {
      if (valor !== undefined) params[clave] = valor;
    });
    return this.http.get<RespuestaPublicaciones>(URL, { params });
  }

  /** datos = FormData con titulo, mensaje e imagen (opcional) */
  crear(datos: FormData) {
    return this.http.post<IPublicacion>(URL, datos);
  }

  eliminar(id: string) {
    return this.http.delete<{ mensaje: string }>(`${URL}/${id}`);
  }

  darMeGusta(id: string) {
    return this.http.post<IPublicacion>(`${URL}/${id}/me-gusta`, {});
  }

  quitarMeGusta(id: string) {
    return this.http.delete<IPublicacion>(`${URL}/${id}/me-gusta`);
  }

  /** Una publicación (página de detalle, Sprint 3) */
  obtener(id: string) {
    return this.http.get<IPublicacion>(`${URL}/${id}`);
  }

  comentarios(id: string, offset = 0, limit = 5) {
    return this.http.get<RespuestaComentarios>(`${URL}/${id}/comentarios`, {
      params: { offset, limit },
    });
  }

  comentar(id: string, mensaje: string) {
    return this.http.post<IComentario>(`${URL}/${id}/comentarios`, { mensaje });
  }

  /** Solo el autor puede editar; el back lo marca como modificado */
  editarComentario(idComentario: string, mensaje: string) {
    return this.http.put<IComentario>(`${environment.API_URL}/comentarios/${idComentario}`, {
      mensaje,
    });
  }
}
