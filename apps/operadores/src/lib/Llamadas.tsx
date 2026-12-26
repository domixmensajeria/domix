import { puertoLlamadas } from '@domix/api/hilos';
import { escucharVivo } from '@domix/api/vivo';
import { LlamadaProvider } from '@domix/ui/llamada';
import { useMemo, type ReactNode } from 'react';
import { useCourierSession } from './CourierSessionProvider';

/** Llamadas de repartidores, conductores y empresas: suenan en cualquier pantalla. */
export function Llamadas({ children }: { children: ReactNode }) {
  const id = useCourierSession().session?.profileId;
  const puerto = useMemo(
    () =>
      puertoLlamadas(
        () => ({}),
        (f) => (id ? escucharVivo([`conductor:${id}`], f) : () => undefined),
      ),
    [id],
  );
  return id ? <LlamadaProvider puerto={puerto}>{children}</LlamadaProvider> : <>{children}</>;
}
