import { useEffect, useState } from 'react';

/** El botón de Google solo se muestra si el servidor de acceso lo tiene activado. */
export function useGoogleDisponible(): boolean {
  const [activo, setActivo] = useState(false);
  useEffect(() => {
    const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
    const clave = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
    if (!url || !clave) return;
    let vivo = true;
    fetch(`${url}/auth/v1/settings`, { headers: { apikey: clave } })
      .then((r) => r.json() as Promise<{ external?: { google?: boolean } }>)
      .then((d) => vivo && setActivo(Boolean(d.external?.google)))
      .catch(() => undefined);
    return () => {
      vivo = false;
    };
  }, []);
  return activo;
}
