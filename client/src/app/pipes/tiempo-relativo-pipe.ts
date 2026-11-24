import { Pipe, PipeTransform } from '@angular/core';

/**
 * Pipe propio (Sprint 4), parecido al "fechaPasada" de la clase 8.
 * Uso: {{ comentario.createdAt | tiempoRelativo }}  ->  "hace 5 minutos"
 */
@Pipe({
  name: 'tiempoRelativo',
})
export class TiempoRelativoPipe implements PipeTransform {
  transform(valor: string | Date | null | undefined): string {
    if (!valor) return '';

    const segundos = Math.floor((Date.now() - new Date(valor).getTime()) / 1000);
    if (segundos < 60) return 'recién';

    const minutos = Math.floor(segundos / 60);
    if (minutos < 60) return `hace ${minutos} ${minutos === 1 ? 'minuto' : 'minutos'}`;

    const horas = Math.floor(minutos / 60);
    if (horas < 24) return `hace ${horas} ${horas === 1 ? 'hora' : 'horas'}`;

    const dias = Math.floor(horas / 24);
    if (dias < 30) return `hace ${dias} ${dias === 1 ? 'día' : 'días'}`;

    return new Date(valor).toLocaleDateString('es-AR');
  }
}
