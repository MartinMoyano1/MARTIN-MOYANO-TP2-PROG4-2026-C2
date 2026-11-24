import { NombreCompletoPipe } from './nombre-completo-pipe';
import { PluralPipe } from './plural-pipe';
import { TiempoRelativoPipe } from './tiempo-relativo-pipe';

describe('Pipes propios', () => {
  it('plural: singular, plural y plural automático', () => {
    const pipe = new PluralPipe();
    expect(pipe.transform(1, 'comentario')).toBe('1 comentario');
    expect(pipe.transform(3, 'comentario')).toBe('3 comentarios');
    expect(pipe.transform(0, 'publicación', 'publicaciones')).toBe('0 publicaciones');
  });

  it('nombreCompleto: arma "Nombre Apellido"', () => {
    const pipe = new NombreCompletoPipe();
    expect(pipe.transform({ nombre: 'Ana', apellido: 'García' })).toBe('Ana García');
    expect(pipe.transform(null)).toBe('');
  });

  it('tiempoRelativo: recién, minutos, horas y días', () => {
    const pipe = new TiempoRelativoPipe();
    const hace = (ms: number) => new Date(Date.now() - ms).toISOString();
    expect(pipe.transform(hace(10_000))).toBe('recién');
    expect(pipe.transform(hace(60_000))).toBe('hace 1 minuto');
    expect(pipe.transform(hace(5 * 60_000))).toBe('hace 5 minutos');
    expect(pipe.transform(hace(3 * 3_600_000))).toBe('hace 3 horas');
    expect(pipe.transform(hace(2 * 86_400_000))).toBe('hace 2 días');
  });
});
