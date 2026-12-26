import { useSyncExternalStore } from 'react';

/**
 * Traducción de toda la app sin tocar cada pantalla: el texto se escribe en español y, si la
 * persona elige inglés, cada nodo se cambia en el sitio (también los que aparecen después).
 */
export type Idioma = 'es' | 'en';
const CLAVE = 'domix_idioma';
const ATRIBUTOS = ['placeholder', 'aria-label', 'title', 'alt'] as const;

let actual: Idioma = 'es';
let traducir: ((t: string) => string | null) | null = null;
let diccionario: () => Promise<{ traducir: (t: string) => string | null }> = () =>
  Promise.resolve({ traducir: () => null });
let vigia: MutationObserver | null = null;
const textos = new WeakMap<Text, { es: string; en: string }>();
const atributos = new WeakMap<Element, Record<string, { es: string; en: string }>>();
const oyentes = new Set<() => void>();

function cambiar(s: string): string | null {
  const nucleo = s.trim();
  if (!nucleo || !/\p{L}/u.test(nucleo)) return null;
  const en = traducir?.(nucleo.replace(/\s+/g, ' '));
  if (en == null) {
    if (import.meta.env.DEV || '__faltan' in window)
      ((window as unknown as { __faltan?: Set<string> }).__faltan ??= new Set()).add(nucleo);
    return null;
  }
  const inicio = s.slice(0, s.indexOf(nucleo));
  return inicio + en + s.slice(inicio.length + nucleo.length);
}

function texto(n: Text) {
  const v = n.nodeValue ?? '';
  if (textos.get(n)?.en === v) return;
  if (n.parentElement?.closest('script,style,[translate="no"],.leaflet-container')) return;
  const en = cambiar(v);
  if (en !== null && en !== v) {
    textos.set(n, { es: v, en });
    n.nodeValue = en;
  }
}
function atributosDe(e: Element) {
  for (const a of ATRIBUTOS) {
    const v = e.getAttribute(a);
    if (!v) continue;
    const guardados = atributos.get(e) ?? {};
    if (guardados[a]?.en === v) continue;
    const en = cambiar(v);
    if (en !== null && en !== v) {
      guardados[a] = { es: v, en };
      atributos.set(e, guardados);
      e.setAttribute(a, en);
    }
  }
}
function recorrer(raiz: Node, conTexto: (n: Text) => void, conElemento: (e: Element) => void) {
  if (raiz instanceof Text) return conTexto(raiz);
  if (!(raiz instanceof Element)) return;
  conElemento(raiz);
  const w = document.createTreeWalker(raiz, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  const lista: Node[] = [];
  while (w.nextNode()) lista.push(w.currentNode);
  for (const n of lista)
    if (n instanceof Text) conTexto(n);
    else conElemento(n as Element);
}

export async function ponerIdioma(i: Idioma) {
  try {
    localStorage.setItem(CLAVE, i);
  } catch {
    /* sin almacenamiento */
  }
  if (i === 'en') {
    traducir ??= (await diccionario()).traducir;
    recorrer(document.body, texto, atributosDe);
    vigia ??= new MutationObserver((cambios) => {
      for (const c of cambios) {
        if (c.type === 'characterData') texto(c.target as Text);
        else if (c.type === 'attributes') atributosDe(c.target as Element);
        else c.addedNodes.forEach((n) => recorrer(n, texto, atributosDe));
      }
    });
    vigia.observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: [...ATRIBUTOS],
    });
  } else {
    vigia?.disconnect();
    recorrer(
      document.body,
      (n) => {
        const g = textos.get(n);
        if (g && n.nodeValue === g.en) n.nodeValue = g.es;
        textos.delete(n);
      },
      (e) => {
        const g = atributos.get(e);
        if (!g) return;
        for (const [a, v] of Object.entries(g))
          if (e.getAttribute(a) === v.en) e.setAttribute(a, v.es);
        atributos.delete(e);
      },
    );
  }
  actual = i;
  document.documentElement.lang = i === 'en' ? 'en' : 'es-CO';
  oyentes.forEach((f) => f());
}

/** Cada sitio trae su diccionario; solo se baja si alguien lo pide. */
export function iniciarIdioma(cargar: typeof diccionario) {
  diccionario = cargar;
  let guardado: string | null = null;
  try {
    guardado = localStorage.getItem(CLAVE);
  } catch {
    /* sin almacenamiento */
  }
  if (guardado === 'en') void ponerIdioma('en');
}

export const useIdioma = () =>
  useSyncExternalStore(
    (f) => {
      oyentes.add(f);
      return () => oyentes.delete(f);
    },
    () => actual,
  );
