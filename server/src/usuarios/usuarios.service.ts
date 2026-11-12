import { ConflictException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import bcrypt from 'bcrypt';
import { Usuario } from './entities/usuario.entity.js';
import { CreateUsuarioDto } from './dto/create-usuario.dto.js';

@Injectable()
export class UsuariosService {
  constructor(@InjectModel(Usuario.name) private usuarioModel: Model<Usuario>) {}

  async create(dto: CreateUsuarioDto, imagenPerfil: string) {
    const correo = dto.correo.toLowerCase().trim();
    const nombreUsuario = dto.nombreUsuario.toLowerCase().trim();

    if (await this.usuarioModel.exists({ correo })) {
      throw new ConflictException('El correo ya está registrado');
    }
    if (await this.usuarioModel.exists({ nombreUsuario })) {
      throw new ConflictException('El nombre de usuario ya está en uso');
    }

    const contrasena = await bcrypt.hash(dto.contrasena, 10);

    // El perfil siempre arranca en "usuario": un administrador se define por
    // otra vía (alta desde el dashboard, Sprint 4, o directamente en la base).
    const usuario = await new this.usuarioModel({
      nombre: dto.nombre,
      apellido: dto.apellido,
      descripcion: dto.descripcion,
      fechaNacimiento: dto.fechaNacimiento,
      correo,
      nombreUsuario,
      contrasena,
      imagenPerfil,
      perfil: 'usuario',
    }).save();

    // Se vuelve a leer para que la respuesta no incluya la contraseña
    return this.findById(usuario.id);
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
}
