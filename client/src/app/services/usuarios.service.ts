import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { environment } from '../../environments/environment';
import IUsuario from '../interfaces/usuario';

const URL = `${environment.API_URL}/usuarios`;

/** Dashboard de usuarios (Sprint 4). El back exige que el token sea de un administrador. */
@Service()
export class ServicioUsuarios {
  private http = inject(HttpClient);

  /** Editar mi perfil: datos = FormData con los campos a cambiar y, si se cambió, imagenPerfil */
  actualizarMiPerfil(datos: FormData) {
    return this.http.patch<IUsuario>(`${URL}/me`, datos);
  }

  listar() {
    return this.http.get<IUsuario[]>(URL);
  }

  /** datos = FormData con los mismos campos del registro + perfil + imagenPerfil */
  crear(datos: FormData) {
    return this.http.post<IUsuario>(URL, datos);
  }

  deshabilitar(id: string) {
    return this.http.delete<IUsuario>(`${URL}/${id}`);
  }

  habilitar(id: string) {
    return this.http.post<IUsuario>(`${URL}/${id}/habilitar`, {});
  }
}
