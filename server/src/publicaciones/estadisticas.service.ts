import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Publicacion } from './entities/publicacion.entity.js';
import { Comentario } from './entities/comentario.entity.js';
import { RangoFechasDto } from './dto/rango-fechas.dto.js';

const ZONA_HORARIA = 'America/Argentina/Buenos_Aires';
const UN_DIA = 24 * 60 * 60 * 1000;

/**
 * Estadísticas del dashboard (Sprint 4). Se calculan con "aggregate" de MongoDB:
 * una lista de pasos ($match filtra, $group agrupa y cuenta, $lookup trae datos
 * de otra colección, $sort ordena...).
 * Solo cuentan las publicaciones activas y los comentarios de publicaciones activas,
 * porque lo dado de baja "deja de estar disponible".
 */
@Injectable()
export class EstadisticasService {
  constructor(
    @InjectModel(Publicacion.name) private publicacionModel: Model<Publicacion>,
    @InjectModel(Comentario.name) private comentarioModel: Model<Comentario>,
  ) {}

  /** Gráfico de barras: cantidad de publicaciones de cada usuario en el lapso. */
  async publicacionesPorUsuario(rango: RangoFechasDto) {
    const { desde, hasta } = this.validarRango(rango);

    const datos = await this.publicacionModel.aggregate([
      { $match: { activa: true, createdAt: { $gte: desde, $lte: hasta } } },
      { $group: { _id: '$usuario', cantidad: { $sum: 1 } } },
      { $lookup: { from: 'Usuarios', localField: '_id', foreignField: '_id', as: 'usuario' } },
      { $unwind: '$usuario' },
      { $project: { _id: 0, nombreUsuario: '$usuario.nombreUsuario', cantidad: 1 } },
      { $sort: { cantidad: -1, nombreUsuario: 1 } },
    ]);

    return { desde, hasta, datos };
  }

  /** Gráfico de líneas: cantidad de comentarios por día en el lapso (los días sin comentarios van en 0). */
  async comentariosPorDia(rango: RangoFechasDto) {
    const { desde, hasta } = this.validarRango(rango);

    const agrupados: { _id: string; cantidad: number }[] = await this.comentarioModel.aggregate([
      { $match: { createdAt: { $gte: desde, $lte: hasta }, publicacion: { $nin: await this.publicacionesInactivas() } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: ZONA_HORARIA } },
          cantidad: { $sum: 1 },
        },
      },
    ]);

    const porDia = new Map(agrupados.map((d) => [d._id, d.cantidad]));
    const datos = this.diasEntre(desde, hasta).map((dia) => ({ dia, cantidad: porDia.get(dia) ?? 0 }));
    const total = datos.reduce((suma, d) => suma + d.cantidad, 0);

    return { desde, hasta, total, datos };
  }

  /** Gráfico de torta: cantidad de comentarios de cada publicación en el lapso. */
  async comentariosPorPublicacion(rango: RangoFechasDto) {
    const { desde, hasta } = this.validarRango(rango);

    const datos = await this.comentarioModel.aggregate([
      { $match: { createdAt: { $gte: desde, $lte: hasta } } },
      { $group: { _id: '$publicacion', cantidad: { $sum: 1 } } },
      { $lookup: { from: 'Publicaciones', localField: '_id', foreignField: '_id', as: 'publicacion' } },
      { $unwind: '$publicacion' },
      { $match: { 'publicacion.activa': true } },
      { $project: { _id: 0, publicacionId: '$_id', titulo: '$publicacion.titulo', cantidad: 1 } },
      { $sort: { cantidad: -1, titulo: 1 } },
    ]);

    return { desde, hasta, datos };
  }

  /** Convierte ?desde&hasta en fechas. Por defecto: los últimos 30 días. Máximo: 1 año. */
  private validarRango({ desde, hasta }: RangoFechasDto) {
    const fin = hasta ? new Date(hasta) : new Date();
    const inicio = desde ? new Date(desde) : new Date(fin.getTime() - 30 * UN_DIA);

    if (inicio > fin) {
      throw new BadRequestException('La fecha "desde" no puede ser posterior a "hasta"');
    }
    if (fin.getTime() - inicio.getTime() > 366 * UN_DIA) {
      throw new BadRequestException('El lapso no puede superar un año');
    }
    return { desde: inicio, hasta: fin };
  }

  /** Ids de las publicaciones dadas de baja (sus comentarios no se cuentan). */
  private async publicacionesInactivas() {
    const ids = await this.publicacionModel.find({ activa: false }).distinct('_id');
    return ids as Types.ObjectId[];
  }

  /** Lista de días "AAAA-MM-DD" (hora argentina) entre dos fechas, inclusive. */
  private diasEntre(desde: Date, hasta: Date) {
    const formato = new Intl.DateTimeFormat('en-CA', { timeZone: ZONA_HORARIA });
    const dias: string[] = [];
    for (let t = desde.getTime(); t <= hasta.getTime() + UN_DIA; t += UN_DIA) {
      const dia = formato.format(new Date(Math.min(t, hasta.getTime())));
      if (!dias.includes(dia)) dias.push(dia);
    }
    return dias;
  }
}
