import { describe, expect, it } from 'vitest';
import { festivos, horarioComercial } from './horario';

const co = (s: string) => horarioComercial(new Date(`${s}-05:00`));
describe('horario para publicidad en Colombia', () => {
  it('calcula los festivos fijos, trasladados y de Semana Santa', () => {
    const f = festivos(2026);
    for (const d of [
      '2026-01-01',
      '2026-01-12',
      '2026-04-02',
      '2026-04-03',
      '2026-05-18',
      '2026-06-08',
      '2026-06-15',
      '2026-06-29',
      '2026-12-25',
    ])
      expect(f.has(d), d).toBe(true);
    expect(f.size).toBe(18);
  });
  it('permite de lunes a viernes de 7 a 19 y sábados de 8 a 15', () => {
    expect(co('2026-12-28T07:00:00')).toBe(true);
    expect(co('2026-12-28T06:59:00')).toBe(false);
    expect(co('2026-12-28T19:00:00')).toBe(false);
    expect(co('2026-12-26T14:59:00')).toBe(true);
    expect(co('2026-12-26T15:00:00')).toBe(false);
  });
  it('nunca domingos ni festivos', () => {
    expect(co('2026-12-27T10:00:00')).toBe(false);
    expect(co('2026-12-25T10:00:00')).toBe(false);
  });
});
