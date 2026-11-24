import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Comentario } from './entities/comentario.entity.js';
import { ListarComentariosDto } from './dto/comentario.dto.js';
import { PublicacionesService, CAMPOS_AUTOR } from './publicaciones.service.js';

@Injectable()
export class ComentariosService {
  constructor(
    @InjectModel(Comentario.name) private comentarioModel: Model<Comentario>,
    private readonly publicacionesService: PublicacionesService,
  ) {}

  /** Comentarios de una publicación, los más recientes primero, paginados. */
  async findByPublicacion(publicacionId: string, { offset, limit }: ListarComentariosDto) {
    await this.publicacionesService.findOneActiva(publicacionId); // 404 si no existe

    const filtro = { publicacion: new Types.ObjectId(publicacionId) };
    const [comentarios, total] = await Promise.all([
      this.comentarioModel
        .find(filtro)
        .sort({ createdAt: -1, _id: -1 })
        .skip(offset)
        .limit(limit)
        .populate('usuario', CAMPOS_AUTOR),
      this.comentarioModel.countDocuments(filtro),
    ]);

    return { comentarios, total, offset, limit };
  }

  async create(publicacionId: string, usuarioId: string, mensaje: string) {
    await this.publicacionesService.findOneActiva(publicacionId);

    const comentario = await new this.comentarioModel({
      publicacion: new Types.ObjectId(publicacionId),
      usuario: new Types.ObjectId(usuarioId),
      mensaje,
    }).save();

    return comentario.populate('usuario', CAMPOS_AUTOR);
  }

  /** Solo el autor puede editar; queda marcado como modificado. */
  async update(comentarioId: string, usuarioId: string, mensaje: string) {
    const comentario = await this.comentarioModel.findById(comentarioId);
    if (!comentario) throw new NotFoundException('El comentario no existe');
    // Si la publicación se dio de baja, sus comentarios dejan de estar disponibles (404)
    await this.publicacionesService.findOneActiva(comentario.publicacion.toString());
    if (comentario.usuario.toString() !== usuarioId) {
      throw new ForbiddenException('Solo podés editar tus propios comentarios');
    }

    comentario.mensaje = mensaje;
    comentario.modificado = true;
    await comentario.save();
    return comentario.populate('usuario', CAMPOS_AUTOR);
  }
}
