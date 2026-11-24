/** Rango de fechas elegido en el dashboard (ISO). */
export interface Rango {
  desde: string;
  hasta: string;
}

export interface PublicacionesPorUsuario {
  datos: { nombreUsuario: string; cantidad: number }[];
}

export interface ComentariosPorDia {
  total: number;
  datos: { dia: string; cantidad: number }[];
}

export interface ComentariosPorPublicacion {
  datos: { publicacionId: string; titulo: string; cantidad: number }[];
}
