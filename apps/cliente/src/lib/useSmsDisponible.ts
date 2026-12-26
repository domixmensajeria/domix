import { useEffect, useState } from 'react';

/** El respaldo por SMS solo se ofrece cuando la API tiene configurada la cuenta de Inalambría. */
export function useSmsDisponible(): boolean {
  const [activo, setActivo] = useState(false);
  useEffect(() => {
    const base =
      (import.meta.env.VITE_API_URL as string | undefined) || 'https://api.domixmensajeria.com';
    let vivo = true;
    fetch(`${base}/api/status`)
      .then((r) => r.text())
      .then((t) => vivo && setActivo(/"inalambria_sms"\s*:\s*true/.test(t)))
      .catch(() => undefined);
    return () => {
      vivo = false;
    };
  }, []);
  return activo;
}
