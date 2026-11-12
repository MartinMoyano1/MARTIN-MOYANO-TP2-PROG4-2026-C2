import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

@Schema({ collection: 'Publicaciones', timestamps: true })
export class Publicacion {
  @Prop({ required: true, trim: true })
  titulo: string;

  @Prop({ required: true, trim: true })
  mensaje: string;

  @Prop({ type: String })
  imagenUrl?: string;

  // Referencia al usuario que la creó (se completa con populate)
  @Prop({ type: Types.ObjectId, ref: 'Usuario', required: true, index: true })
  usuario: Types.ObjectId;

  // Ids de los usuarios que dieron "me gusta" (uno por usuario)
  @Prop({ type: [Types.ObjectId], ref: 'Usuario', default: [] })
  meGusta: Types.ObjectId[];

  // Contador para poder ordenar por cantidad de "me gusta" sin calcularlo cada vez
  @Prop({ type: Number, default: 0 })
  cantidadMeGusta: number;

  // Baja lógica: nunca se borra de la base, solo se marca como inactiva
  @Prop({ type: Boolean, default: true })
  activa: boolean;
}

export const PublicacionSchema = SchemaFactory.createForClass(Publicacion);
