/** Domingo de Pascua (algoritmo gregoriano), base de los festivos móviles. */
function pascua(a: number): Date {
  const g = a % 19;
  const c = Math.floor(a / 100);
  const h = (c - Math.floor(c / 4) - Math.floor((8 * c + 13) / 25) + 19 * g + 15) % 30;
  const i = h - Math.floor(h / 28) * (1 - Math.floor(29 / (h + 1)) * Math.floor((21 - g) / 11));
  const j = (a + Math.floor(a / 4) + i + 2 - c + Math.floor(c / 4)) % 7;
  const l = i - j;
  const mes = 3 + Math.floor((l + 40) / 44);
  return new Date(Date.UTC(a, mes - 1, l + 28 - 31 * Math.floor(mes / 4)));
}
const clave = (d: Date) => d.toISOString().slice(0, 10);
const mas = (d: Date, n: number) => new Date(d.getTime() + n * 864e5);

/** Festivos de Colombia, con los que la Ley 51 de 1983 pasa al lunes. */
export function festivos(a: number): Set<string> {
  const fijo = (m: number, d: number) => new Date(Date.UTC(a, m - 1, d));
  const lunes = (d: Date) => mas(d, (8 - d.getUTCDay()) % 7);
  const p = pascua(a);
  return new Set(
    [
      fijo(1, 1),
      fijo(5, 1),
      fijo(7, 20),
      fijo(8, 7),
      fijo(12, 8),
      fijo(12, 25),
      lunes(fijo(1, 6)),
      lunes(fijo(3, 19)),
      lunes(fijo(6, 29)),
      lunes(fijo(8, 15)),
      lunes(fijo(10, 12)),
      lunes(fijo(11, 1)),
      lunes(fijo(11, 11)),
      mas(p, -3),
      mas(p, -2),
      mas(p, 43),
      mas(p, 64),
      mas(p, 71),
    ].map(clave),
  );
}

/** Horario para publicidad (Ley 2300 de 2023): lunes a viernes 7-19, sábados 8-15, hora de Colombia. */
export function horarioComercial(ahora: Date): boolean {
  const co = new Date(ahora.getTime() - 5 * 3600000);
  const dia = co.getUTCDay();
  const h = co.getUTCHours();
  if (dia === 0 || festivos(co.getUTCFullYear()).has(clave(co))) return false;
  return dia === 6 ? h >= 8 && h < 15 : h >= 7 && h < 19;
}
