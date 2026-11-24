export type Perfil = 'usuario' | 'administrador';

export default interface IUsuario {
  _id: string;
  nombre: string;
  apellido: string;
  correo: string;
  nombreUsuario: string;
  fechaNacimiento: string;
  descripcion: string;
  imagenPerfil: string;
  perfil: Perfil;
  habilitado: boolean;
  createdAt?: string;
}

export interface RespuestaAuth {
  token: string;
  usuario: IUsuario;
}

/** Lo que va dentro del JWT (lo arma el back en AuthService.generarToken). */
export interface PayloadToken {
  sub: string;
  nombreUsuario: string;
  perfil: Perfil;
  iat: number; // emitido (segundos)
  exp: number; // vence (segundos)
}
