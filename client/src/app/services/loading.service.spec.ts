import { TestBed } from '@angular/core/testing';
import { Loading } from './loading.service';

describe('Loading', () => {
  it('sigue cargando hasta que terminan todos los pedidos', () => {
    const loading = TestBed.inject(Loading);
    expect(loading.cargando()).toBe(false);

    loading.empezo();
    loading.empezo();
    expect(loading.cargando()).toBe(true);

    loading.termino();
    expect(loading.cargando()).toBe(true); // todavía falta uno

    loading.termino();
    expect(loading.cargando()).toBe(false);
  });

  it('nunca baja de cero', () => {
    const loading = TestBed.inject(Loading);
    loading.termino();
    loading.empezo();
    expect(loading.cargando()).toBe(true);
  });
});
