import { describe, expect, it } from 'vitest';
import { buscarLugares, direccionCercana, leerDireccion } from './lugares';

const primero = (q: string) => buscarLugares(q, 'buenaventura')[0];

describe('buscador de direcciones', () => {
  it('entiende la nomenclatura escrita de cualquier forma', () => {
    const igual = { via: 'Carrera 5', cruce: '10', metros: 20 };
    for (const q of [
      'cra 5 # 10-20',
      'Cra5 #10-20',
      'carrera 5 10 20',
      'kr 5 no 10 - 20',
      'K 5 # 10 20',
    ])
      expect(leerDireccion(q), q).toMatchObject(igual);
    expect(leerDireccion('calle 1 con carrera 3')).toMatchObject({
      via: 'Calle 1',
      cruce: '3',
      cruceTipo: 'Carrera',
    });
    expect(leerDireccion('cl 6a # 12b-04 apto 201')).toMatchObject({
      via: 'Calle 6A',
      cruce: '12B',
      metros: 4,
      resto: 'apto 201',
    });
    expect(leerDireccion('bellavista')).toBeNull();
  });
  it('responde desde la primera letra y perdona un dedazo', () => {
    expect(buscarLugares('b', 'buenaventura').length).toBeGreaterThan(3);
    expect(primero('bellavista')?.nombre).toBe('Bellavista');
    expect(primero('bellabista')?.nombre).toContain('Bellavista');
    expect(primero('independencia')?.nombre).toContain('Independencia');
    expect(primero('barrio el centro')?.nombre).toBe('Centro');
  });
  it('conserva la manzana y la casa cuando reconoce el barrio', () => {
    expect(primero('bellavista mz 4 casa 10')).toMatchObject({ nombre: 'Bellavista mz 4 casa 10' });
  });
  it('ubica un cruce y una dirección con número', () => {
    const l = primero('calle 1 # 3-20');
    expect(l?.nombre).toBe('Calle 1 # 3-20');
    expect(l!.lat).toBeGreaterThan(3.8);
    expect(direccionCercana(l!.lat, l!.lon)).not.toBeNull();
  });
  it('busca sitios de Cali aparte', () => {
    expect(buscarLugares('chipichape', 'cali')[0]?.nombre).toMatch(/chipichape/i);
  });
});
