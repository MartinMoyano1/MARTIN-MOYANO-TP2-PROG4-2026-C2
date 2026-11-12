/** Datos públicos del autor que el back agrega con populate. */
export interface IAutor {
  _id: string;
  nombre: string;
  apellido: string;
  nombreUsuario: string;
  imagenPerfil: string;
}

export interface IPublicacion {
  _id: string;
  titulo: string;
  mensaje: string;
  imagenUrl?: string;
  usuario: IAutor;
  meGusta: string[]; // ids de usuarios que dieron me gusta
  cantidadMeGusta: number;
  createdAt: string;
}

export interface IComentario {
  _id: string;
  mensaje: string;
  usuario: IAutor;
  modificado: boolean;
  createdAt: string;
}

export type Orden = 'fecha' | 'meGusta';

export interface RespuestaPublicaciones {
  publicaciones: IPublicacion[];
  total: number;
  offset: number;
  limit: number;
}

export interface RespuestaComentarios {
  comentarios: IComentario[];
  total: number;
  offset: number;
  limit: number;
}
