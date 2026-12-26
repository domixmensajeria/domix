import { puertoLlamadas, refCliente, refReceptor } from '@domix/api/hilos';
import { escucharVivo } from '@domix/api/vivo';
import { LlamadaProvider } from '@domix/ui/llamada';
import { useMemo, type ReactNode } from 'react';
import { useClientSession } from './ClientSessionProvider';
import { clavesRecibe, llaveDe } from './llaves';

/** Llamadas del cliente: suenan en cualquier pantalla de la app. */
export function Llamadas({ children }: { children: ReactNode }) {
  const { phone } = useClientSession();
  const telefono = phone ?? localStorage.getItem('domix_cliente_phone');
  const puerto = useMemo(
    () =>
      puertoLlamadas(
        (hilo = '') => llaveDe(hilo),
        (f) => {
          let vivo = true;
          let callar = () => undefined as void;
          void Promise.all([
            ...(telefono ? [refCliente(telefono)] : []),
            ...clavesRecibe().map(refReceptor),
          ]).then((refs) => {
            if (vivo && refs.length) callar = escucharVivo(refs, f);
          });
          return () => {
            vivo = false;
            callar();
          };
        },
        () => clavesRecibe().map((token) => ({ token })),
      ),
    [telefono],
  );
  return <LlamadaProvider puerto={puerto}>{children}</LlamadaProvider>;
}
