import { Pipe, PipeTransform } from '@angular/core';

/**
 * Pipe propio (Sprint 4): arma "Nombre Apellido" a partir de un usuario.
 * Uso: {{ usuario | nombreCompleto }}  ->  "Ana García"
 */
@Pipe({
  name: 'nombreCompleto',
})
export class NombreCompletoPipe implements PipeTransform {
  transform(usuario: { nombre: string; apellido: string } | null | undefined): string {
    if (!usuario) return '';
    return `${usuario.nombre} ${usuario.apellido}`.trim();
  }
}
