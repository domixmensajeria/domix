/** Empaque de productos en cajas, para enviar a la bodega o despachar. */
export interface Medidas {
  largo: number;
  ancho: number;
  alto: number;
}
export interface ProductoEmpacable extends Medidas {
  id: number;
  peso: number;
}
export interface CajaArmada extends Medidas {
  id: string;
  items: Array<{ id: number; cantidad: number }>;
}
export const CAJAS = [
  { id: 'chica', nombre: 'Chica', largo: 25, ancho: 20, alto: 15 },
  { id: 'mediana', nombre: 'Mediana', largo: 40, ancho: 30, alto: 30 },
  { id: 'grande', nombre: 'Grande', largo: 60, ancho: 40, alto: 40 },
] as const;
/** Una persona la levanta sin ayuda. */
export const PESO_MAX_CAJA = 25;
/** Nunca se llena al 100%: queda aire entre productos y relleno. */
const LLENADO = 0.85;

const vol = (m: Medidas) => m.largo * m.ancho * m.alto;
const lados = (m: Medidas) => [m.largo, m.ancho, m.alto].sort((a, b) => b - a);
export const entra = (p: Medidas, caja: Medidas) => {
  const c = lados(caja);
  return lados(p).every((x, i) => x <= c[i]!);
};

/** Cuánto lleva una caja: porcentaje de espacio, peso y qué está mal. */
export function revisarCaja(caja: CajaArmada, productos: readonly ProductoEmpacable[]) {
  let volumen = 0;
  let peso = 0;
  let unidades = 0;
  let grande = false;
  for (const it of caja.items) {
    const p = productos.find((x) => x.id === it.id);
    if (!p) continue;
    volumen += vol(p) * it.cantidad;
    peso += p.peso * it.cantidad;
    unidades += it.cantidad;
    if (it.cantidad > 0 && !entra(p, caja)) grande = true;
  }
  const lleno = Math.round((volumen / (vol(caja) * LLENADO)) * 100);
  return {
    lleno,
    peso: Math.round(peso * 10) / 10,
    unidades,
    problema: grande
      ? 'Hay un producto que no cabe en esta caja.'
      : lleno > 100
        ? 'Está muy llena. Usa otra caja.'
        : peso > PESO_MAX_CAJA
          ? `Pesa más de ${PESO_MAX_CAJA} kg. Repártela en dos.`
          : null,
  };
}

/** Propone las cajas para lo que se va a enviar, de lo más grande a lo más pequeño. */
export function empacar(
  lista: ReadonlyArray<{ id: number; cantidad: number }>,
  productos: readonly ProductoEmpacable[],
): CajaArmada[] {
  const cajas: CajaArmada[] = [];
  const pendientes = lista
    .flatMap((l) => {
      const p = productos.find((x) => x.id === l.id);
      return p && l.cantidad > 0 ? [{ p, n: l.cantidad }] : [];
    })
    .sort((a, b) => vol(b.p) - vol(a.p));
  const total = pendientes.reduce((t, { p, n }) => t + vol(p) * n, 0);
  const libre = new Map<CajaArmada, { v: number; kg: number }>();
  const nueva = (p: ProductoEmpacable): CajaArmada => {
    // La más chica donde quepa todo lo que falta; si nada alcanza, la más grande donde entre.
    const sirven = CAJAS.filter((c) => entra(p, c));
    const c = sirven.find((x) => vol(x) * LLENADO >= total) ?? sirven.at(-1);
    const [largo, ancho, alto] = c
      ? [c.largo, c.ancho, c.alto]
      : [p.largo + 4, p.ancho + 4, p.alto + 4].map(Math.ceil);
    const caja: CajaArmada = {
      id: `${c?.id ?? 'propia'}-${cajas.length + 1}`,
      largo: largo!,
      ancho: ancho!,
      alto: alto!,
      items: [],
    };
    cajas.push(caja);
    libre.set(caja, { v: vol(caja) * (c ? LLENADO : 1), kg: PESO_MAX_CAJA });
    return caja;
  };
  for (const { p, n } of pendientes) {
    let faltan = n;
    while (faltan > 0 && cajas.length < 100) {
      const cuantos = (c: CajaArmada) => {
        const l = libre.get(c)!;
        return entra(p, c) ? Math.min(Math.floor(l.v / vol(p)), Math.floor(l.kg / p.peso)) : 0;
      };
      let caja = cajas.find((c) => cuantos(c) > 0);
      caja ??= nueva(p);
      // Un producto solo más pesado que el límite va en su propia caja.
      const van = Math.min(faltan, Math.max(1, cuantos(caja)));
      const l = libre.get(caja)!;
      l.v -= vol(p) * van;
      l.kg -= p.peso * van;
      const ya = caja.items.find((x) => x.id === p.id);
      if (ya) ya.cantidad += van;
      else caja.items.push({ id: p.id, cantidad: van });
      faltan -= van;
    }
  }
  return cajas;
}
