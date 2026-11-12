import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Publicacion } from './entities/publicacion.entity.js';
import { CreatePublicacionDto } from './dto/create-publicacion.dto.js';
import { ListarPublicacionesDto } from './dto/listar-publicaciones.dto.js';
import type { PayloadToken } from '../auth/usuario-actual.decorator.js';

// Datos públicos del autor que se agregan a cada publicación
export const CAMPOS_AUTOR = 'nombre apellido nombreUsuario imagenPerfil';

@Injectable()
export class PublicacionesService {
  constructor(
    @InjectModel(Publicacion.name) private publicacionModel: Model<Publicacion>,
  ) {}

  async create(dto: CreatePublicacionDto, usuarioId: string, imagenUrl?: string) {
    const publicacion = await new this.publicacionModel({
      titulo: dto.titulo,
      mensaje: dto.mensaje,
      imagenUrl,
      usuario: new Types.ObjectId(usuarioId),
    }).save();

    return publicacion.populate('usuario', CAMPOS_AUTOR);
  }

  async findAll({ orden, usuario, offset, limit }: ListarPublicacionesDto) {
    const filtro: Record<string, unknown> = { activa: true };
    if (usuario) filtro.usuario = new Types.ObjectId(usuario);

    // Siempre desempatamos por fecha y por _id para que la paginación sea estable
    const ordenamiento: Record<string, 1 | -1> =
      orden === 'meGusta'
        ? { cantidadMeGusta: -1, createdAt: -1, _id: -1 }
        : { createdAt: -1, _id: -1 };

    const [publicaciones, total] = await Promise.all([
      this.publicacionModel
        .find(filtro)
        .sort(ordenamiento)
        .skip(offset)
        .limit(limit)
        .populate('usuario', CAMPOS_AUTOR),
      this.publicacionModel.countDocuments(filtro),
    ]);

    return { publicaciones, total, offset, limit };
  }

  async findOneActiva(id: string) {
    const publicacion = await this.publicacionModel
      .findOne({ _id: id, activa: true })
      .populate('usuario', CAMPOS_AUTOR);
    if (!publicacion) throw new NotFoundException('La publicación no existe');
    return publicacion;
  }

  /** Baja lógica: solo el autor o un administrador. */
  async remove(id: string, usuario: PayloadToken) {
    const publicacion = await this.publicacionModel.findOne({ _id: id, activa: true });
    if (!publicacion) throw new NotFoundException('La publicación no existe');

    const esAutor = publicacion.usuario.toString() === usuario.sub;
    if (!esAutor && usuario.perfil !== 'administrador') {
      throw new ForbiddenException('Solo podés eliminar tus propias publicaciones');
    }

    publicacion.activa = false;
    await publicacion.save();
    return { mensaje: 'Publicación eliminada' };
  }

  /**
   * Agrega el "me gusta" solo si el usuario todavía no lo había dado.
   * La condición y la actualización van en una sola operación atómica,
   * así dos clicks simultáneos no pueden sumar dos veces.
   */
  async darMeGusta(id: string, usuarioId: string) {
    const usuario = new Types.ObjectId(usuarioId);
    const actualizada = await this.publicacionModel
      .findOneAndUpdate(
        { _id: id, activa: true, meGusta: { $ne: usuario } },
        { $push: { meGusta: usuario }, $inc: { cantidadMeGusta: 1 } },
        { returnDocument: 'after' },
      )
      .populate('usuario', CAMPOS_AUTOR);

    if (!actualizada) {
      await this.findOneActiva(id); // 404 si no existe
      throw new ConflictException('Ya le diste me gusta a esta publicación');
    }
    return actualizada;
  }

  /** Quita el "me gusta" solo si el usuario lo había dado antes. */
  async quitarMeGusta(id: string, usuarioId: string) {
    const usuario = new Types.ObjectId(usuarioId);
    const actualizada = await this.publicacionModel
      .findOneAndUpdate(
        { _id: id, activa: true, meGusta: usuario },
        { $pull: { meGusta: usuario }, $inc: { cantidadMeGusta: -1 } },
        { returnDocument: 'after' },
      )
      .populate('usuario', CAMPOS_AUTOR);

    if (!actualizada) {
      await this.findOneActiva(id); // 404 si no existe
      throw new ConflictException('No le habías dado me gusta a esta publicación');
    }
    return actualizada;
  }
}
