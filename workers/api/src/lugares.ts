import datos from './lugares.json';

/**
 * Buscador propio de Buenaventura (y sitios clave de Cali) con datos de OpenStreetMap:
 * responde desde la primera letra, entiende barrios, sitios, calles, cruces y direcciones
 * escritas de cualquier forma («cra 5 10 20», «calle 1 con carrera 3», «bellavista mz 4»).
 */
type Punto = [lat: number, lon: number];
interface Datos {
  /** nombre, tipo (b barrio, l lugar, a aproximado), lat, lon */
  buenaventura: Array<[string, 'b' | 'l' | 'a', number, number]>;
  cali: Array<[string, 'b' | 'l' | 'a', number, number]>;
  /** vía → tramos de puntos */
  vias: Record<string, Punto[][]>;
  /** vía, número («10-20»), lat, lon */
  numeros: Array<[string, string, number, number]>;
}
const D = datos as unknown as Datos;

export interface Lugar {
  nombre: string;
  tipo: 'barrio' | 'lugar' | 'direccion' | 'via';
  lat: number;
  lon: number;
  zona?: string;
  aproximada?: boolean;
}

export const plano = (t: string) =>
  t
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9#ñ -]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const metros = (a: Punto, b: Punto) => {
  const x = (b[1] - a[1]) * 111_050 * Math.cos((a[0] * Math.PI) / 180);
  const y = (b[0] - a[0]) * 110_570;
  return Math.hypot(x, y);
};

const VIA: Array<[RegExp, string]> = [
  [/^(calle|call|cll|cl|clle|c)$/, 'Calle'],
  [/^(carrera|carrer|cra|cr|kra|kr|k|crr|cara)$/, 'Carrera'],
  [/^(diagonal|diag|dg)$/, 'Diagonal'],
  [/^(transversal|transv|trans|tv|tr)$/, 'Transversal'],
  [/^(avenida|avda|av)$/, 'Avenida'],
];
const tipoVia = (t: string) => VIA.find(([re]) => re.test(t))?.[1] ?? null;

interface Direccion {
  via: string;
  tipo: string;
  cruceTipo: string | null;
  cruce: string | null;
  metros: number | null;
  resto: string;
}

/** «cra 5a # 10-20 apto 3» → vía Carrera 5A, cruce 10, 20 metros, resto «apto 3». */
export function leerDireccion(q: string): Direccion | null {
  const t = plano(q)
    .replace(/([a-z])(\d)/g, (m, a: string, b: string) => (tipoVia(a) ? `${a} ${b}` : m))
    .replace(/\b(calle|cll|cl|cra|kra|carrera|cr|kr|dg|tv|av)(\d)/g, '$1 $2')
    .replace(/(#|\bno\b|\bnro\b|\bnum\b|\bnumero\b|\bcon\b|\by\b|\besquina\b|\besq\b)/g, ' # ')
    .replace(/(\d+[a-z]?)\s*-\s*(\d+)/g, '$1 - $2')
    .replace(/\s+/g, ' ')
    .trim();
  const m = t.match(
    /^([a-z]+) (\d{1,3})(?:\s?([a-z])(?![a-z]))?(?: (bis|sur|norte|este|oeste))?(?:(?: #)? (?:([a-z]+) )?(\d{1,3})(?:\s?([a-z])(?![a-z]))?(?:(?: -)? (\d{1,3})\b)?)?(.*)$/,
  );
  if (!m) return null;
  const tipo = tipoVia(m[1]!);
  if (!tipo) return null;
  const cruceTipo = m[5] ? tipoVia(m[5]) : null;
  if (m[5] && !cruceTipo) return null;
  return {
    tipo,
    via: `${tipo} ${Number(m[2])}${(m[3] ?? '').toUpperCase()}`,
    cruceTipo,
    cruce: m[6] ? `${Number(m[6])}${(m[7] ?? '').toUpperCase()}` : null,
    metros: m[8] ? Number(m[8]) : null,
    resto: (m[9] ?? '').replace(/#/g, '').trim(),
  };
}

const barrios = D.buenaventura.filter((x) => x[1] !== 'l');
function zonaDe(p: Punto): string | undefined {
  let mejor: string | undefined;
  let d = 900;
  for (const [n, , lat, lon] of barrios) {
    const x = metros(p, [lat, lon]);
    if (x < d) {
      d = x;
      mejor = n;
    }
  }
  return mejor;
}

/** Cruces de dos vías (una misma calle puede tener varios tramos en la ciudad). */
function cruces(a: string, b: string): Punto[] {
  const r: Array<{ p: Punto; d: number }> = [];
  for (const ta of D.vias[a] ?? [])
    for (const tb of D.vias[b] ?? []) {
      let mejor: { p: Punto; d: number } | null = null;
      for (const pa of densificar(ta))
        for (const pb of tb) {
          const d = metros(pa, pb);
          if (!mejor || d < mejor.d) mejor = { p: pb, d };
        }
      if (mejor && mejor.d < 45) r.push(mejor);
    }
  r.sort((x, y) => x.d - y.d);
  const unicos: Punto[] = [];
  for (const x of r) if (!unicos.some((u) => metros(u, x.p) < 120)) unicos.push(x.p);
  return unicos.slice(0, 3);
}
/** Puntos cada ~20 m, para que un cruce a mitad de cuadra también se encuentre. */
function densificar(t: Punto[]): Punto[] {
  const r: Punto[] = [];
  for (let i = 0; i < t.length - 1; i++) {
    const [a, b] = [t[i]!, t[i + 1]!];
    const n = Math.max(1, Math.ceil(metros(a, b) / 20));
    for (let k = 0; k < n; k++)
      r.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  }
  if (t.length) r.push(t[t.length - 1]!);
  return r;
}

/** Camina `m` metros por la vía desde el cruce, hacia el cruce siguiente. */
function avanzar(via: string, desde: Punto, hacia: Punto | null, m: number): Punto {
  if (!hacia || m < 4) return desde;
  let mejor = desde;
  let dif = Infinity;
  for (const t of D.vias[via] ?? [])
    for (const p of densificar(t)) {
      if (metros(p, hacia) > metros(desde, hacia)) continue;
      const x = Math.abs(metros(desde, p) - m);
      if (x < dif) {
        dif = x;
        mejor = p;
      }
    }
  return dif < 40 ? mejor : desde;
}

function porDireccion(q: string): Lugar[] {
  const d = leerDireccion(q);
  if (!d) return [];
  const punto = (p: Punto, nombre: string, tipo: Lugar['tipo'], aproximada = false): Lugar => ({
    nombre: d.resto ? `${nombre} ${d.resto}` : nombre,
    tipo,
    lat: p[0],
    lon: p[1],
    zona: zonaDe(p),
    aproximada,
  });
  if (!d.cruce) {
    const tramos = [...(D.vias[d.via] ?? [])].sort((a, b) => b.length - a.length);
    const vistos: Lugar[] = [];
    for (const t of tramos) {
      const p = t[Math.floor(t.length / 2)]!;
      if (!vistos.some((v) => v.zona === zonaDe(p))) vistos.push(punto(p, d.via, 'via', true));
    }
    return vistos.slice(0, 4);
  }
  const opuesta =
    d.cruceTipo ?? (d.tipo === 'Carrera' || d.tipo === 'Transversal' ? 'Calle' : 'Carrera');
  const cruceNombre = `${opuesta} ${d.cruce}`;
  if (d.metros === null) {
    const texto = d.cruceTipo ? `${d.via} con ${cruceNombre}` : `${d.via} # ${d.cruce}`;
    return cruces(d.via, cruceNombre).map((p) => punto(p, texto, 'direccion'));
  }
  const numero = `${d.cruce}-${d.metros}`;
  const nombre = `${d.via} # ${numero}`;
  const exactas = D.numeros.filter(([v, n]) => v === d.via && n === numero);
  if (exactas.length)
    return exactas.map(([, , lat, lon]) => punto([lat, lon], nombre, 'direccion'));
  const base = Number.parseInt(d.cruce, 10);
  const enCruce = cruces(d.via, cruceNombre);
  if (enCruce.length)
    return enCruce.map((p) => {
      const sigue = cruces(d.via, `${opuesta} ${base + 1}`)
        .concat(cruces(d.via, `${opuesta} ${d.cruce}A`))
        .sort((a, b) => metros(a, p) - metros(b, p))[0];
      return punto(avanzar(d.via, p, sigue ?? null, d.metros!), nombre, 'direccion');
    });
  // Sin ese cruce en el mapa: la casa numerada más parecida de la misma vía.
  const cerca = D.numeros
    .filter(([v]) => v === d.via)
    .map((x) => ({ x, dif: Math.abs(Number.parseInt(x[1], 10) - base) }))
    .sort((a, b) => a.dif - b.dif)[0];
  if (cerca && cerca.dif <= 3) return [punto([cerca.x[2], cerca.x[3]], nombre, 'direccion', true)];
  return porDireccion(d.via).map((l) => ({ ...l, nombre, tipo: 'direccion' as const }));
}

/** Distancia de edición con tope 1: perdona un dedazo. */
function casi(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  return (
    a.slice(i + 1) === b.slice(i + 1) ||
    a.slice(i + 1) === b.slice(i) ||
    a.slice(i) === b.slice(i + 1)
  );
}

const SOBRAN = new Set([
  'barrio',
  'el',
  'la',
  'los',
  'las',
  'de',
  'del',
  'en',
  'buenaventura',
  'cali',
]);
const indice = (l: Datos['buenaventura']) =>
  l.map((x) => {
    const p = plano(x[0]);
    return { x, p, w: p.split(/[ -]/).filter(Boolean) };
  });
const INDICE = { buenaventura: indice(D.buenaventura), cali: indice(D.cali) };

/** Como la gente los llama → como están en el mapa. */
const ALIAS: Array<[RegExp, string]> = [
  [/\bunivalle\b/, 'universidad del valle'],
  [/\bjuan 23\b/, 'juan xxiii'],
  [/\b6 de enero\b/, 'seis de enero'],
  [/\b12 de abril\b/, 'doce de abril'],
  [/\b14 de julio\b/, 'catorce de julio'],
  [/\b(sprbun|puerto)\b/, 'sociedad portuaria'],
  [/\bterminal de buses\b/, 'terminal de transportes'],
];

function porNombre(q: string, ciudad: 'buenaventura' | 'cali'): Lugar[] {
  const p = ALIAS.reduce((t, [de, a]) => t.replace(de, a), plano(q))
    .replace(/#/g, ' ')
    .trim();
  if (!p) return [];
  const todas = p.split(/[ -]+/);
  const fuertes = todas.filter((t) => !SOBRAN.has(t));
  const palabras = fuertes.length ? fuertes : todas;
  const r: Array<{ v: number; l: Lugar }> = [];
  for (const { x, p: n, w } of INDICE[ciudad]) {
    let v = 0;
    let nombre = x[0];
    if (n === p) v = 120;
    else if (n.startsWith(p)) v = 100;
    else if (palabras.every((t) => w.some((y) => y.startsWith(t)))) v = 80;
    else if (p.length >= 4 && n.includes(p)) v = 60;
    else if (
      palabras.every((t) =>
        w.some((y) => y.startsWith(t) || (t.length >= 5 && casi(t, y.slice(0, t.length)))),
      )
    )
      v = 50;
    else if (x[1] !== 'l') {
      // «bellavista mz 4 casa 10»: el barrio está, lo demás es detalle de la casa.
      const propias = w.filter((y) => !SOBRAN.has(y));
      if (
        propias.length &&
        propias.every((y) => todas.some((t) => t === y || (y.length >= 5 && casi(t, y))))
      ) {
        const detalle = todas.filter(
          (t) => !w.some((y) => y === t || (y.length >= 5 && casi(t, y))) && !SOBRAN.has(t),
        );
        if (detalle.length) nombre = `${x[0]} ${detalle.join(' ')}`;
        v = 45;
      }
    }
    if (!v) continue;
    if (x[1] === 'b') v += 6;
    v -= Math.min(5, n.length / 12);
    const punto: Punto = [x[2], x[3]];
    r.push({
      v,
      l: {
        nombre,
        tipo: x[1] === 'l' ? 'lugar' : 'barrio',
        lat: x[2],
        lon: x[3],
        aproximada: x[1] === 'a',
        zona: x[1] === 'l' && ciudad === 'buenaventura' ? zonaDe(punto) : undefined,
      },
    });
  }
  return r.sort((a, b) => b.v - a.v).map((x) => x.l);
}

export function buscarLugares(q: string, ciudad: 'buenaventura' | 'cali'): Lugar[] {
  const lista = [...(ciudad === 'buenaventura' ? porDireccion(q) : []), ...porNombre(q, ciudad)];
  const unicos: Lugar[] = [];
  for (const l of lista)
    if (
      !unicos.some(
        (u) => plano(u.nombre) === plano(l.nombre) && metros([u.lat, u.lon], [l.lat, l.lon]) < 400,
      )
    )
      unicos.push(l);
  return unicos.slice(0, 7);
}

/** Dirección de un punto del mapa: la casa numerada más cercana, o la vía y el barrio. */
export function direccionCercana(lat: number, lon: number): Lugar | null {
  const p: Punto = [lat, lon];
  const casa = D.numeros
    .map((x) => ({ x, d: metros(p, [x[2], x[3]]) }))
    .sort((a, b) => a.d - b.d)[0];
  if (casa && casa.d < 28)
    return { nombre: `${casa.x[0]} # ${casa.x[1]}`, tipo: 'direccion', lat, lon, zona: zonaDe(p) };
  let via: string | null = null;
  let dv = 45;
  for (const [n, tramos] of Object.entries(D.vias))
    for (const t of tramos) {
      if (metros(p, t[0]!) > 3000) continue;
      for (const y of densificar(t)) {
        const d = metros(p, y);
        if (d < dv) {
          dv = d;
          via = n;
        }
      }
    }
  const zona = zonaDe(p);
  if (via) return { nombre: via, tipo: 'via', lat, lon, zona };
  return zona ? { nombre: zona, tipo: 'barrio', lat, lon } : null;
}
