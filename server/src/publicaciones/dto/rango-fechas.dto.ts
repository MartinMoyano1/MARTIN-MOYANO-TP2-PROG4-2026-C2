import { IsDateString, IsOptional } from 'class-validator';

/** ?desde=&hasta= (fechas ISO). Si no vienen: los últimos 30 días. */
export class RangoFechasDto {
  @IsOptional()
  @IsDateString({}, { message: 'La fecha "desde" no es válida' })
  desde?: string;

  @IsOptional()
  @IsDateString({}, { message: 'La fecha "hasta" no es válida' })
  hasta?: string;
}
