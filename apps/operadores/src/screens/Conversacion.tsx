import { hiloArchivo, hiloEnviar, hiloListar } from '@domix/api/hilos';
import { escucharVivo } from '@domix/api/vivo';
import { Chat, type PuertoChat } from '@domix/ui/chat';
import { useMemo } from 'react';
import { useNavigate, useParams } from 'react-router';

const RAPIDAS = ['Voy en camino', 'Ya llegué', '¿Me das una seña?', 'Hay mucho tráfico'];

export function Conversacion() {
  const { hilo = '' } = useParams();
  const navigate = useNavigate();
  const puerto = useMemo<PuertoChat>(
    () => ({
      listar: (desde) => hiloListar(hilo, {}, desde),
      enviar: (m) => hiloEnviar(hilo, {}, m),
      archivo: (id) => hiloArchivo(hilo, id),
      escuchar: (f) => escucharVivo([`hilo:${hilo.slice(2)}`], f),
    }),
    [hilo],
  );
  return (
    <Chat
      key={hilo}
      puerto={puerto}
      rapidas={hilo.startsWith('S:') ? [] : RAPIDAS}
      onVolver={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}
    />
  );
}
