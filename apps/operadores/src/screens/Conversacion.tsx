import { hiloArchivo, hiloEnviar, hiloListar } from '@domix/api/hilos';
import { escucharVivo } from '@domix/api/vivo';
import { Chat, type PuertoChat } from '@domix/ui/chat';
import { useCourierSession } from '../lib/CourierSessionProvider';
import { useMemo } from 'react';
import { useNavigate, useParams } from 'react-router';

const RAPIDAS = ['Voy en camino', 'Ya llegué', '¿Me das una seña?', 'Hay mucho tráfico'];

export function Conversacion() {
  const { hilo = '' } = useParams();
  const navigate = useNavigate();
  const empresa = useCourierSession().session?.role === 'empresa' && !hilo.startsWith('S:');
  const puerto = useMemo<PuertoChat>(
    () => ({
      listar: (desde) => hiloListar(hilo, {}, desde),
      enviar: (m) => hiloEnviar(hilo, {}, m),
      archivo: (id) => hiloArchivo(hilo, id),
      escuchar: (f) => escucharVivo([`hilo:${hilo.slice(2)}`], f),
    }),
    [hilo],
  );
  const detalle = empresa
    ? { texto: 'Mis envíos', abrir: () => navigate('/empresa/envios') }
    : /^R:e\d+$/.test(hilo)
      ? { texto: 'Ver paquete', abrir: () => navigate('/cali/encomienda') }
      : /^[PRN]:/.test(hilo)
        ? { texto: 'Ver pedido', abrir: () => navigate('/home/entrega') }
        : hilo.startsWith('C:')
          ? { texto: 'Ver viaje', abrir: () => navigate('/cali') }
          : hilo.startsWith('E:')
            ? { texto: 'Ver paquete', abrir: () => navigate('/cali/encomienda') }
            : null;
  return (
    <Chat
      key={hilo}
      puerto={puerto}
      hilo={hilo}
      {...(detalle ? { detalle } : {})}
      rapidas={hilo.startsWith('S:') ? [] : RAPIDAS}
      onVolver={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}
    />
  );
}
