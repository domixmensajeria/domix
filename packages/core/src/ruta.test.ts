import { describe, expect, it } from 'vitest';
import { enMetro, girar, medirRuta, metros, restoDe, rumbo, ubicarEnRuta } from './ruta';

// Ele: al norte y después al oriente.
const ele = medirRuta([
  [3.88, -77.03],
  [3.89, -77.03],
  [3.89, -77.02],
]);

describe('ruta en vivo', () => {
  it('mide en metros', () => {
    expect(metros([3.88, -77.03], [3.89, -77.03])).toBeCloseTo(1113.2, 0);
    expect(ele.total).toBeGreaterThan(2200);
  });
  it('ubica el GPS sobre la vía y dice cuánto se desvió', () => {
    const p = ubicarEnRuta(ele, { lat: 3.885, lon: -77.0301 });
    expect(p.recorrido).toBeCloseTo(556.6, 0);
    expect(p.desvio).toBeGreaterThan(5);
    expect(p.desvio).toBeLessThan(15);
  });
  it('avanza por la curva y no en línea recta', () => {
    const a = enMetro(ele, 600);
    const b = enMetro(ele, 1600);
    expect(a.rumbo).toBeCloseTo(0, 5);
    expect(b.rumbo).toBeCloseTo(90, 5);
    expect(b.punto[0]).toBeCloseTo(3.89, 6);
  });
  it('el resto empieza donde va el vehículo y termina en la meta', () => {
    const r = restoDe(ele, 1600);
    expect(r).toHaveLength(2);
    expect(r.at(-1)).toEqual([3.89, -77.02]);
    expect(enMetro(ele, 99999).punto).toEqual([3.89, -77.02]);
  });
  it('gira por el lado corto', () => {
    expect(girar(350, 10)).toBe(370);
    expect(girar(10, 350)).toBe(-10);
    expect(rumbo([0, 0], [-1, 0])).toBe(180);
  });
});
