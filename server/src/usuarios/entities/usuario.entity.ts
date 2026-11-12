import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

export type Perfil = 'usuario' | 'administrador';

@Schema({ collection: 'Usuarios', timestamps: true })
export class Usuario {
  @Prop({ required: true, trim: true })
  nombre: string;

  @Prop({ required: true, trim: true })
  apellido: string;

  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  correo: string;

  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  nombreUsuario: string;

  // select: false -> nunca se devuelve salvo que se pida explícitamente
  @Prop({ required: true, select: false })
  contrasena: string;

  @Prop({ required: true })
  fechaNacimiento: Date;

  @Prop({ required: true, trim: true })
  descripcion: string;

  @Prop({ required: true })
  imagenPerfil: string;

  @Prop({
    type: String, // necesario: Mongoose no infiere el tipo de una unión
    required: true,
    enum: ['usuario', 'administrador'],
    default: 'usuario',
  })
  perfil: Perfil;

  // Baja lógica (Sprint 4)
  @Prop({ required: true, default: true })
  habilitado: boolean;
}

export const UsuarioSchema = SchemaFactory.createForClass(Usuario);
