import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import bcrypt from 'bcrypt';
import { Usuario } from './entities/usuario.entity.js';
import type { Perfil } from './entities/usuario.entity.js';
import { CreateUsuarioDto } from './dto/create-usuario.dto.js';
import { UpdateUsuarioDto } from './dto/update-usuario.dto.js';

@Injectable()
export class UsuariosService {
  constructor(@InjectModel(Usuario.name) private usuarioModel: Model<Usuario>) {}

  /** 409 si el correo o el nombre de usuario ya están en uso. */
  async verificarDisponible(correo: string, nombreUsuario: string) {
    if (await this.usuarioModel.exists({ correo: correo.toLowerCase().trim() })) {
      throw new ConflictException('El correo ya está registrado');
    }
    if (await this.usuarioModel.exists({ nombreUsuario: nombreUsuario.toLowerCase().trim() })) {
      throw new ConflictException('El nombre de usuario ya está en uso');
    }
  }

  /**
   * Crea un usuario. Desde el registro el perfil siempre es "usuario";
   * solo un administrador (dashboard, Sprint 4) puede crear otro administrador.
   */
  async create(dto: CreateUsuarioDto, imagenPerfil: string, perfil: Perfil = 'usuario') {
    const correo = dto.correo.toLowerCase().trim();
    const nombreUsuario = dto.nombreUsuario.toLowerCase().trim();
    await this.verificarDisponible(correo, nombreUsuario);

    const contrasena = await bcrypt.hash(dto.contrasena, 10);

    try {
      const usuario = await new this.usuarioModel({
        nombre: dto.nombre,
        apellido: dto.apellido,
        descripcion: dto.descripcion,
        fechaNacimiento: dto.fechaNacimiento,
        correo,
        nombreUsuario,
        contrasena,
        imagenPerfil,
        perfil,
      }).save();

      // Se vuelve a leer para que la respuesta no incluya la contraseña
      return this.findById(usuario.id);
    } catch (error) {
      // Dos registros simultáneos con el mismo dato: los frena el índice unique
      if ((error as { code?: number }).code === 11000) {
        throw new ConflictException('El correo o el nombre de usuario ya están en uso');
      }
      throw error;
    }
  }

  /** Listado para el dashboard: los más nuevos primero. */
  findAll() {
    return this.usuarioModel.find().sort({ createdAt: -1, _id: -1 });
  }

  findById(id: string) {
    return this.usuarioModel.findById(id);
  }

  /** Busca por correo o por nombre de usuario e incluye la contraseña (hash). */
  findByIdentificadorConContrasena(identificador: string) {
    const valor = identificador.toLowerCase().trim();
    return this.usuarioModel
      .findOne({ $or: [{ correo: valor }, { nombreUsuario: valor }] })
      .select('+contrasena');
  }

  /** Editar mi perfil: actualiza solo los campos que llegaron (y la foto, si se cambió). */
  async actualizar(id: string, dto: UpdateUsuarioDto, imagenPerfil?: string) {
    if (dto.fechaNacimiento && new Date(dto.fechaNacimiento) > new Date()) {
      throw new BadRequestException('La fecha de nacimiento no puede ser posterior a hoy');
    }

    const { nombre, apellido, fechaNacimiento, descripcion } = dto;
    const cambios = Object.fromEntries(
      Object.entries({ nombre, apellido, fechaNacimiento, descripcion, imagenPerfil }).filter(
        ([, valor]) => valor !== undefined,
      ),
    );

    const usuario = await this.usuarioModel.findByIdAndUpdate(id, cambios, {
      returnDocument: 'after',
      runValidators: true,
    });
    if (!usuario) throw new NotFoundException('El usuario no existe');
    return usuario;
  }

  /** Alta y baja lógica (Sprint 4). Un administrador no puede deshabilitarse a sí mismo. */
  async cambiarHabilitado(id: string, habilitado: boolean, idAdmin: string) {
    // String(): ParseObjectIdPipe convierte el id en ObjectId, el del token es texto
    if (!habilitado && String(id) === idAdmin) {
      throw new BadRequestException('No podés deshabilitar tu propia cuenta');
    }

    const usuario = await this.usuarioModel.findByIdAndUpdate(
      id,
      { habilitado },
      { returnDocument: 'after' },
    );
    if (!usuario) throw new NotFoundException('El usuario no existe');
    return usuario;
  }
}
