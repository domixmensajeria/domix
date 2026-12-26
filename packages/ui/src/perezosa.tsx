import { lazy, useState, type ComponentType } from 'react';
import { matchPath } from 'react-router';

export type Pantalla = ComponentType & { traer?: () => Promise<unknown> };

/**
 * Pantalla que se descarga aparte. Si ya está en el celular se pinta de una vez, sin pasar por la
 * espera; `lazy` siempre muestra antes la carga y eso se nota como un parpadeo.
 */
export function perezosa(pedir: () => Promise<{ default: ComponentType }>): Pantalla {
  let lista: ComponentType | null = null;
  const traer = () =>
    pedir().then((m) => {
      lista = m.default;
      return m;
    });
  const Lenta = lazy(traer);
  const Vista: Pantalla = () => {
    // Se decide al entrar: cambiarla después borraría lo que la persona escribió.
    const [Actual] = useState<ComponentType>(() => lista ?? Lenta);
    return <Actual />;
  };
  Vista.traer = traer;
  return Vista;
}

/** Trae la pantalla de la dirección actual y luego monta la app; nunca espera más de 3 segundos. */
export function montarCon(
  rutas: ReadonlyArray<{ path: string; Component: Pantalla }>,
  ruta: string,
  montar: () => void,
) {
  const r = rutas.find((x) => matchPath(x.path, ruta)) ?? rutas.find((x) => x.path === '/');
  const tope = new Promise((ok) => window.setTimeout(ok, 3000));
  void Promise.race([r?.Component.traer?.().catch(() => undefined), tope]).then(montar);
}
