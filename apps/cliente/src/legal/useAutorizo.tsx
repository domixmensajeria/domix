import { datosAutorizar } from '@domix/api/rpcs';
import { VERSION_LEGAL } from '@domix/core';
import { useAutorizaciones, type DocAutoriza } from '@domix/ui';
import { lazy, Suspense, useState } from 'react';

const VentanaLegal = lazy(() => import('./VentanaLegal'));

/** Casillas de autorización de la app de clientes, con los textos en ventana. */
export function useAutorizo(origen: string) {
  const [ver, setVer] = useState<DocAutoriza | null>(null);
  const a = useAutorizaciones(origen, VERSION_LEGAL, datosAutorizar, setVer);
  return {
    ...a,
    nodo: (
      <>
        {a.nodo}
        {ver ? (
          <Suspense fallback={null}>
            <VentanaLegal id={ver} cerrar={() => setVer(null)} />
          </Suspense>
        ) : null}
      </>
    ),
  };
}
