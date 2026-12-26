import { hiloArchivo, hiloEnviar, hiloListar } from '@domix/api/hilos';
import { escucharVivo } from '@domix/api/vivo';
import { Chat as ChatDomix, type PuertoChat } from '@domix/ui/chat';
import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { llaveDe, tomarClaveRecibe } from '../lib/llaves';

const RAPIDAS = ['¿Dónde vienes?', 'Ya bajo', 'Déjalo en portería', 'Gracias'];

/** Conversación de un pedido, un viaje a Cali o un caso de soporte. */
export function Chat() {
  const { code, hilo: directo } = useParams();
  const hilo = directo ?? `P:${code ?? ''}`;
  const navigate = useNavigate();
  // Antes de la primera consulta: el enlace trae la clave después de #.
  useState(() => tomarClaveRecibe(hilo));
  const puerto = useMemo<PuertoChat>(
    () => ({
      listar: (desde) => hiloListar(hilo, llaveDe(hilo), desde),
      enviar: (m) => hiloEnviar(hilo, llaveDe(hilo), m),
      archivo: (id) => hiloArchivo(hilo, id, llaveDe(hilo)),
      escuchar: (f) => escucharVivo([`hilo:${hilo.slice(2)}`], f),
    }),
    [hilo],
  );
  const ref = hilo.slice(2);
  const detalle =
    hilo.startsWith('P:') || /^R:(?!e\d+$)/.test(hilo)
      ? { texto: 'Ver pedido', abrir: () => navigate(`/seguimiento/${encodeURIComponent(ref)}`) }
      : hilo.startsWith('C:')
        ? {
            texto: 'Mi tiquete',
            abrir: () => navigate(`/cali/ticket?codigo=${encodeURIComponent(ref)}`),
          }
        : null;
  return (
    <ChatDomix
      key={hilo}
      puerto={puerto}
      hilo={hilo}
      {...(detalle ? { detalle } : {})}
      rapidas={hilo.startsWith('S:') ? [] : RAPIDAS}
      onVolver={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}
    />
  );
}
