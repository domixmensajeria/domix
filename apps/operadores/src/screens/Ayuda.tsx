import { soporteCrear, soporteMios, type CasoMio } from '@domix/api/hilos';
import { escucharVivo } from '@domix/api/vivo';
import { getSession } from '@domix/api/storage';
import { Soporte } from '@domix/ui/soporte';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { Marco } from '../lib/Marco';

/** Soporte para repartidores y conductores: su sesión ya dice quiénes son. */
export function Ayuda() {
  const navigate = useNavigate();
  const [casos, setCasos] = useState<CasoMio[] | null>(null);
  useEffect(() => {
    const cargar = () =>
      void soporteMios().then(({ data }) => setCasos(Array.isArray(data) ? data : []));
    cargar();
    return escucharVivo([`conductor:${getSession()?.profileId ?? '0'}`], cargar);
  }, []);
  return (
    <Marco>
      <Soporte
        casos={casos}
        persona={null}
        onVolver={() => navigate('/cuenta')}
        onAbrir={(c) => navigate(`/chat/S:${c}`)}
        onCrear={async (c) => {
          const { data, error } = await soporteCrear(c);
          if (error || !data?.ok)
            return data?.error ?? 'No pudimos enviarlo. Revisa tu internet e intenta otra vez.';
          void navigate(`/chat/S:${data.codigo ?? ''}`);
          return null;
        }}
      />
    </Marco>
  );
}
