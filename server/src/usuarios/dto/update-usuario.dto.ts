import { IsDateString, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

/**
 * Editar mi perfil: todos los campos son opcionales (se cambia solo lo que llega).
 * El correo y el nombre de usuario no se editan porque son los datos con los que se ingresa.
 */
export class UpdateUsuarioDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'El nombre no puede estar vacío' })
  @MaxLength(40, { message: 'El nombre es demasiado largo' })
  nombre?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'El apellido no puede estar vacío' })
  @MaxLength(40, { message: 'El apellido es demasiado largo' })
  apellido?: string;

  @IsOptional()
  @IsDateString({}, { message: 'La fecha de nacimiento no es válida' })
  fechaNacimiento?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'La descripción no puede estar vacía' })
  @MaxLength(300, { message: 'La descripción es demasiado larga' })
  descripcion?: string;
}
