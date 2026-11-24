import { Pipe, PipeTransform } from '@angular/core';

/**
 * Pipe propio (Sprint 4): escribe la cantidad con la palabra en singular o plural.
 * Uso: {{ total | plural: 'comentario' : 'comentarios' }}  ->  "1 comentario" / "3 comentarios"
 * Si no se pasa el plural, se agrega una "s".
 */
@Pipe({
  name: 'plural',
})
export class PluralPipe implements PipeTransform {
  transform(cantidad: number, singular: string, plural = singular + 's'): string {
    return `${cantidad} ${cantidad === 1 ? singular : plural}`;
  }
}
