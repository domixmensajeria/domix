import { puertoLlamadas, refCliente } from '@domix/api/hilos';
import { escucharVivo } from '@domix/api/vivo';
import { LlamadaProvider } from '@domix/ui/llamada';
import { useMemo, type ReactNode } from 'react';
import { useClientSession } from './ClientSessionProvider';
import { llaveDe } from './llaves';

/** Llamadas del cliente: suenan en cualquier pantalla de la app. */
export function Llamadas({ children }: { children: ReactNode }) {
  const { phone } = useClientSession();
  const telefono = phone ?? localStorage.getItem('domix_cliente_phone');
  const puerto = useMemo(
    () =>
      puertoLlamadas(
        (hilo = '') => llaveDe(hilo),
        (f) => {
          if (!telefono) return () => undefined;
          let vivo = true;
          let callar = () => undefined as void;
          void refCliente(telefono).then((r) => {
            if (vivo) callar = escucharVivo([r], f);
          });
          return () => {
            vivo = false;
            callar();
          };
        },
      ),
    [telefono],
  );
  return <LlamadaProvider puerto={puerto}>{children}</LlamadaProvider>;
}
