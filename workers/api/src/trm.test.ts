import { expect, it } from 'vitest';
import { trmDelDia } from './trm';

const filas = [
  { valor: '3390', vigenciadesde: '2026-12-29T00:00:00.000' },
  { valor: '3386.6', vigenciadesde: '2026-12-25T00:00:00.000' },
];
it('usa la tasa vigente hoy, también en fin de semana, y nunca la de mañana', () => {
  expect(trmDelDia(filas, '2026-12-27')).toEqual({ trm: 3386.6, fecha: '2026-12-25' });
  expect(trmDelDia(filas, '2026-12-29')?.trm).toBe(3390);
});
it('descarta datos dañados', () => {
  expect(trmDelDia([{ valor: 'x', vigenciadesde: '2026-12-25' }], '2026-12-27')).toBeNull();
});
