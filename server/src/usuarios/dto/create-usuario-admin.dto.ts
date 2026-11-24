import { IsIn } from 'class-validator';
import { CreateUsuarioDto } from './create-usuario.dto.js';
import type { Perfil } from '../entities/usuario.entity.js';

/** Alta desde el dashboard: mismos datos que el registro + el perfil elegido. */
export class CreateUsuarioAdminDto extends CreateUsuarioDto {
  @IsIn(['usuario', 'administrador'], { message: 'El perfil debe ser "usuario" o "administrador"' })
  perfil: Perfil;
}
