import { hiloListar, soporteCrear, soporteMios, type CasoMio } from '@domix/api/hilos';
import { suscribirPush } from '@domix/api/push';
import { normTel } from '@domix/core';
import { Soporte } from '@domix/ui/soporte';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { BarraFlotante } from '../lib/BarraFlotante';
import { Ajustes } from '../lib/Ajustes';
import { useClientSession } from '../lib/ClientSessionProvider';
import { casosGuardados, guardarClaveCaso, llaveDe } from '../lib/llaves';

/** Soporte para clientes, con o sin cuenta. */
export function Ayuda() {
  const navigate = useNavigate();
  const session = useClientSession();
  const [casos, setCasos] = useState<CasoMio[] | null>(null);
  useEffect(() => {
    let vivo = true;
    void (async () => {
      const { data } = await soporteMios(llaveDe('P:'));
      const mios = Array.isArray(data) ? data : [];
      const sueltos = casosGuardados().filter((c) => !mios.some((m) => m.codigo === c));
      const otros = await Promise.all(
        sueltos.map(async (codigo): Promise<CasoMio | null> => {
          const r = (await hiloListar(`S:${codigo}`, llaveDe(`S:${codigo}`))).data;
          return r?.ok
            ? {
                codigo,
                asunto: r.titulo,
                categoria: 'otro',
                estado: 'en_proceso',
                actualizado_at: r.mensajes.at(-1)?.creado_at ?? '',
                nuevos: 0,
              }
            : null;
        }),
      );
      if (vivo) setCasos([...mios, ...otros.filter((x): x is CasoMio => x !== null)]);
    })();
    return () => {
      vivo = false;
    };
  }, []);
  const nombre = localStorage.getItem('domix_cliente_nombre') ?? '';
  const telefono = session.phone ?? localStorage.getItem('domix_cliente_phone') ?? '';
  return (
    <>
      <Soporte
        casos={casos}
        persona={session.verified && nombre ? null : { nombre, telefono }}
        extra={<Ajustes movil />}
        onVolver={() => navigate('/')}
        onAbrir={(c) => navigate(`/chat/S:${c}`)}
        onCrear={async (c) => {
          const { data, error } = await soporteCrear({
            ...c,
            nombre: c.nombre || nombre,
            telefono: normTel(c.telefono || telefono),
          });
          if (error || !data?.ok || !data.codigo)
            return data?.error ?? 'No pudimos enviarlo. Revisa tu internet e intenta otra vez.';
          if (data.clave) guardarClaveCaso(data.codigo, data.clave);
          const codigo = data.codigo;
          if ('Notification' in window)
            void Notification.requestPermission().then((p) =>
              p === 'granted' ? suscribirPush([codigo]) : undefined,
            );
          void navigate(`/chat/S:${codigo}`);
          return null;
        }}
      />
      <BarraFlotante />
    </>
  );
}
