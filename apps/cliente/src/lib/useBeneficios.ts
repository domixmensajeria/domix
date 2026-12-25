import { canjearPuntosDomix, clienteBeneficios } from '@domix/api/rpcs';
import { useCallback, useEffect, useState } from 'react';
import { useClientSession } from './ClientSessionProvider';

const FALLA = 'No pudimos guardar. Intenta de nuevo.';
const TEXTO: Record<string, string> = {
  verifica_tu_celular: 'Primero verifica tu celular en «Iniciar sesión».',
  datos_invalidos: 'Revisa el documento y la fecha.',
  puntos_insuficientes: 'Todavía no tienes esos puntos.',
  minimo_50_puntos: 'Puedes canjear desde 50 puntos.',
};

/** Puntos Domix, cédula y cumpleaños, siempre desde la base (nada se inventa ni queda solo en el equipo). */
export function useBeneficios() {
  const { phone, deviceToken, refreshWallet } = useClientSession();
  const [puntos, setPuntos] = useState(0);
  const [completo, setCompleto] = useState<boolean | null>(null);

  useEffect(() => {
    if (!phone || !deviceToken) return;
    let vivo = true;
    void clienteBeneficios(phone, deviceToken).then(({ data }) => {
      if (!vivo || !data?.ok) return;
      setPuntos(data.puntos ?? 0);
      setCompleto(Boolean(data.completo));
    });
    return () => {
      vivo = false;
    };
  }, [phone, deviceToken]);

  /** Devuelve null si guardó, o el motivo. */
  const guardar = useCallback(
    async (documento: string, nacimiento: string): Promise<string | null> => {
      if (!phone || !deviceToken) return TEXTO.verifica_tu_celular!;
      const { data } = await clienteBeneficios(phone, deviceToken, documento, nacimiento);
      if (!data?.ok) return TEXTO[data?.error ?? ''] ?? FALLA;
      setCompleto(Boolean(data.completo));
      return null;
    },
    [phone, deviceToken],
  );

  const canjear = useCallback(
    async (cuantos: number): Promise<string | null> => {
      if (!phone || !deviceToken) return TEXTO.verifica_tu_celular!;
      const { data } = await canjearPuntosDomix(phone, cuantos, deviceToken);
      if (!data?.ok) return TEXTO[data?.error ?? ''] ?? 'No pudimos canjear. Intenta de nuevo.';
      setPuntos(data.puntos_restantes ?? 0);
      await refreshWallet();
      return null;
    },
    [phone, deviceToken, refreshWallet],
  );

  return { verificado: Boolean(phone && deviceToken), puntos, completo, guardar, canjear };
}
