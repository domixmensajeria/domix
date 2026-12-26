import { describe, expect, it } from 'vitest';
import { empacar, PESO_MAX_CAJA, revisarCaja } from './empaque';

const P = [
  { id: 1, largo: 30, ancho: 20, alto: 3, peso: 0.3 },
  { id: 2, largo: 55, ancho: 35, alto: 30, peso: 12 },
  { id: 3, largo: 90, ancho: 20, alto: 20, peso: 40 },
];
const unidades = (c: ReturnType<typeof empacar>, id: number) =>
  c.flatMap((x) => x.items.filter((i) => i.id === id)).reduce((t, i) => t + i.cantidad, 0);

describe('empaque', () => {
  it('no pierde ni inventa unidades y ninguna caja queda mal', () => {
    const cajas = empacar(
      [
        { id: 1, cantidad: 137 },
        { id: 2, cantidad: 5 },
      ],
      P,
    );
    expect(unidades(cajas, 1)).toBe(137);
    expect(unidades(cajas, 2)).toBe(5);
    for (const c of cajas) expect(revisarCaja(c, P).problema).toBeNull();
  });
  it('usa una caja chica para poco y mide a la medida lo que no cabe', () => {
    expect(empacar([{ id: 1, cantidad: 1 }], P)[0]!.id).toBe('mediana-1');
    const larga = empacar([{ id: 3, cantidad: 2 }], P);
    expect(larga).toHaveLength(2);
    expect(larga[0]!.largo).toBeGreaterThanOrEqual(90);
  });
  it('avisa cuando pesa demasiado', () => {
    const caja = { id: 'x', largo: 60, ancho: 40, alto: 40, items: [{ id: 1, cantidad: 100 }] };
    expect(revisarCaja(caja, P).peso).toBeGreaterThan(PESO_MAX_CAJA);
    expect(revisarCaja(caja, P).problema).not.toBeNull();
  });
});
