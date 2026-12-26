import { CabinaDemo, Onboarding, type PaginaOnboarding } from '@domix/ui';
import { useSyncExternalStore } from 'react';
import { useLocation } from 'react-router';

type Tipo = 'repartidor' | 'placa';

const GUIAS: Record<Tipo, { accion: string; paginas: PaginaOnboarding[] }> = {
  repartidor: {
    accion: 'Empezar a repartir',
    paginas: [
      {
        foto: '/fotos/domi-moto.webp',
        foco: '55% 28%',
        titulo: 'Tu moto, tu horario',
        texto: 'Toca Conectarme cuando quieras trabajar. Te mostramos los pedidos abiertos.',
      },
      {
        foto: '/fotos/reparto.webp',
        foco: '50% 25%',
        dato: 'Tienes 25 segundos para decidir',
        titulo: 'Primero ves cuánto ganas',
        texto: 'El valor para ti, la distancia y la ruta salen antes de aceptar.',
      },
      {
        foto: '/fotos/entrega-puerta.webp',
        foco: '50% 26%',
        titulo: 'Entrega con PIN',
        texto: 'El cliente te dicta 4 números. Los escribes y el servicio queda cerrado.',
      },
      {
        foto: '/fotos/equipo.webp',
        foco: '50% 48%',
        dato: 'Nequi, Daviplata o Bancolombia',
        titulo: 'Retira desde la app',
        texto: 'En Ganancias ves tu saldo y pides el retiro a tu cuenta.',
      },
    ],
  },
  placa: {
    accion: 'Ir a mi viaje',
    paginas: [
      {
        foto: '/fotos/camioneta-via.webp',
        foco: '50% 66%',
        dato: 'El 90% del puesto es tuyo',
        titulo: 'Un turno cada 35 minutos',
        texto: 'Toca Tomar turno y ya te ven los pasajeros de Buenaventura y Cali.',
      },
      {
        escena: () => <CabinaDemo reservando />,
        titulo: 'Mira quién va en cada puesto',
        texto: 'Los vendidos se encienden. Toca uno y ves quién es y qué lleva.',
      },
      {
        foto: '/fotos/equipaje.webp',
        foco: '50% 30%',
        titulo: 'Pide el PIN, cobra y arranca',
        texto: 'Cada pasajero te dicta cuatro números. Cobras el saldo y sales.',
      },
      {
        foto: '/fotos/van.webp',
        foco: '50% 45%',
        dato: 'El 70% de cada paquete es tuyo',
        titulo: 'Mandados y paquetes, en Envíos',
        texto: 'Aparte de tus viajes: toma mandados en la ciudad y paquetes entre ciudades.',
      },
    ],
  },
};

const CLAVE = 'domix_guia2_';
const oyentes = new Set<() => void>();
const avisar = () => oyentes.forEach((o) => o());

function vista(tipo: Tipo) {
  try {
    return localStorage.getItem(CLAVE + tipo) === '1';
  } catch {
    return true;
  }
}

/** Vuelve a mostrar la guía (desde Cuenta). */
export function repetirGuia(tipo: Tipo) {
  localStorage.removeItem(CLAVE + tipo);
  avisar();
}

/** La primera vez que entra, explica la app en 4 pantallas. */
export function Guia({ tipo }: { tipo: Tipo }) {
  const { pathname } = useLocation();
  const ya = useSyncExternalStore(
    (cb) => {
      oyentes.add(cb);
      return () => oyentes.delete(cb);
    },
    () => vista(tipo),
  );
  // Nunca tapa un servicio en curso.
  if (ya || pathname.startsWith('/home/')) return null;
  return (
    <Onboarding
      id={`conductor_${tipo}`}
      {...GUIAS[tipo]}
      cerrar={() => {
        try {
          localStorage.setItem(CLAVE + tipo, '1');
        } catch {
          /* sin almacenamiento */
        }
        avisar();
      }}
    />
  );
}
