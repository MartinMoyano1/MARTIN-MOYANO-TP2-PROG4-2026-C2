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
}

export interface RespuestaAuth {
  token: string;
  usuario: IUsuario;
}
