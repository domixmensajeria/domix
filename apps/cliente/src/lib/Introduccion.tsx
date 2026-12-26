import { CabinaDemo, Onboarding, type PaginaOnboarding } from '@domix/ui';
import { useState } from 'react';
import { useLocation } from 'react-router';
import type { TicketCali } from './cali';
import { PaseAbordar } from './PaseAbordar';

/** Tiquete de ejemplo para la bienvenida. */
const TIQUETE_MUESTRA: TicketCali = {
  codigo: 'DX-EJEMPLO',
  estado: 'confirmada',
  puesto: 4,
  pasajero: 'Tu nombre',
  precio: 70000,
  abono_sugerido: 21000,
  abono_pagado: 21000,
  saldo: 49000,
  origen: 'Buenaventura',
  destino: 'Cali',
  hora: '2026-12-26T09:05:00-05:00',
  placa: 'DMX 026',
  conductor: 'Marta',
  punto_encuentro: 'El Retén',
  pin: '2580',
};

interface Guia {
  paginas: PaginaOnboarding[];
  accion: string;
}

const INTRO: Record<string, Guia> = {
  inicio: {
    accion: 'Empezar',
    paginas: [
      {
        foto: '/intro/pide-todo.webp',
        foco: '50% 22%',
        titulo: 'Pídelo desde donde estés',
        texto: 'Comida, mercado, farmacia o un favor. Domix te lo lleva.',
      },
      {
        foto: '/intro/entrega-sol.webp',
        foco: '50% 30%',
        titulo: 'Míralo llegar en vivo',
        texto: 'Sigues la moto en el mapa y entregamos solo con tu PIN.',
      },
      {
        foto: '/intro/camioneta-via.webp',
        foco: '50% 78%',
        titulo: 'A Cali cada 35 minutos',
        texto: 'Escoge tu puesto y aparta con el 30%. El resto, al subir.',
      },
      {
        foto: '/intro/negocio-abierto.webp',
        foco: '50% 40%',
        titulo: 'Tu negocio también crece',
        texto: 'Guardamos, empacamos y repartimos tus ventas.',
      },
      {
        foto: '/intro/paga-facil.webp',
        foco: '50% 70%',
        titulo: 'Paga como quieras',
        texto: 'Tarjeta, Nequi, PSE, efectivo o tu saldo Domix.',
      },
    ],
  },
  domicilio: {
    accion: 'Pedir mi domicilio',
    paginas: [
      {
        foto: '/intro/domi-moto.webp',
        foco: '55% 28%',
        dato: 'Desde $6.000',
        titulo: 'Tú pides. Domix llega.',
        texto: 'A cualquier barrio de Buenaventura y Cali.',
      },
      {
        foto: '/intro/en-casa.webp',
        foco: '50% 26%',
        dato: 'Precio antes de confirmar',
        titulo: 'Míralo venir en vivo',
        texto: 'Pon las dos direcciones y sigue la moto calle por calle.',
      },
      {
        foto: '/intro/entrega-puerta.webp',
        foco: '50% 26%',
        titulo: 'Solo tú tienes el PIN',
        texto: 'Díctalo con tu pedido en la mano. Sin PIN no se entrega.',
      },
    ],
  },
  mandado: {
    accion: 'Pedir un mandado',
    paginas: [
      {
        foto: '/intro/mercado.webp',
        foco: '50% 20%',
        dato: 'Desde $5.000',
        titulo: 'Nosotros hacemos la vuelta',
        texto: 'El mercado, la farmacia, un pago o la fila. Tú sigue en lo tuyo.',
      },
      {
        foto: '/intro/farmacia.webp',
        foco: '50% 24%',
        dato: '15 minutos incluidos',
        titulo: 'Cuéntanos qué necesitas',
        texto:
          'Escribe la lista o la diligencia. Si la fila se alarga, pagas $250 por minuto extra.',
      },
      {
        foto: '/intro/mercado-casa.webp',
        foco: '50% 24%',
        titulo: 'Directo a tu puerta',
        texto: 'Sigues el recorrido en vivo y cierras la entrega con tu PIN.',
      },
    ],
  },
  mensajeria: {
    accion: 'Enviar un sobre',
    paginas: [
      {
        foto: '/intro/entrega-puerta.webp',
        foco: '50% 26%',
        dato: 'Desde $6.000',
        titulo: 'Papeles que llegan a la mano',
        texto: 'Sobres, contratos y firmas en Buenaventura y Cali.',
      },
      {
        foto: '/intro/entrega-sol.webp',
        foco: '50% 30%',
        titulo: 'Sabes quién lo recibió',
        texto: 'Sigues el recorrido en vivo y la entrega se cierra con PIN.',
      },
    ],
  },
  cali: {
    accion: 'Elegir mi puesto',
    paginas: [
      {
        foto: '/intro/camioneta-via.webp',
        foco: '50% 66%',
        dato: 'Precio fijo',
        titulo: 'Un carro cada 35 minutos',
        texto: 'Sales hoy o mañana, y el puesto vale lo mismo a cualquier hora.',
      },
      {
        escena: () => <CabinaDemo />,
        titulo: 'Escoge tu asiento',
        texto: 'Toca el que más te guste. Se enciende y es tuyo.',
      },
      {
        foto: '/intro/equipaje.webp',
        foco: '50% 30%',
        dato: 'Mochila, maleta o mascota',
        titulo: 'Tu equipaje también va',
        texto: 'Dinos qué llevas y el conductor te guarda el espacio.',
      },
      {
        escena: () => (
          <div style={{ width: 'min(330px, 90%)', margin: '0 auto', zoom: 0.66 }}>
            <PaseAbordar ticket={TIQUETE_MUESTRA} muestra />
          </div>
        ),
        titulo: 'Tu tiquete, con QR y PIN',
        texto: 'Apartas con el 30%. Al subir muestras el QR y pagas el resto.',
      },
    ],
  },
  encomienda: {
    accion: 'Enviar una caja',
    paginas: [
      {
        foto: '/intro/encomienda.webp',
        foco: '50% 35%',
        dato: 'Desde $26.000',
        titulo: 'Un pedacito de casa, hasta Cali',
        texto: 'Enviamos tu caja a Cali y también la traemos a Buenaventura.',
      },
      {
        foto: '/intro/medir.webp',
        foco: '50% 30%',
        titulo: 'Mide, pesa y listo',
        texto: 'Con el tamaño y el peso ves el valor de tu envío al instante.',
      },
      {
        foto: '/intro/van.webp',
        foco: '50% 45%',
        titulo: 'Viaja con código de entrega',
        texto: 'Quien recibe dicta el código. Sin código no se entrega.',
      },
    ],
  },
  masiva: {
    accion: 'Armar mi ruta',
    paginas: [
      {
        foto: '/intro/tienda.webp',
        foco: '50% 25%',
        dato: '$4.000 por punto',
        titulo: 'Vendiste. Ahora a repartir.',
        texto: 'Para tiendas y marcas con varios clientes el mismo día.',
      },
      {
        foto: '/intro/equipo.webp',
        foco: '50% 48%',
        titulo: 'Una sola vuelta para todos',
        texto: 'Carga tus direcciones y armamos la ruta más corta.',
      },
      {
        foto: '/intro/reparto.webp',
        foco: '50% 25%',
        titulo: 'Cada entrega, registrada',
        texto: 'Sabes qué llegó, a quién y a qué hora.',
      },
    ],
  },
  logistica: {
    accion: 'Ver los servicios',
    paginas: [
      {
        foto: '/intro/puerto.webp',
        foco: '50% 50%',
        titulo: 'Del puerto al Pacífico y al país',
        texto: 'Bodega, distribución, encomiendas y viajes en un solo lugar.',
      },
      {
        foto: '/intro/bodega.webp',
        foco: '50% 22%',
        dato: '$1.000 por unidad al mes',
        titulo: 'Tu bodega sin pagar arriendo',
        texto: 'Guardamos tu inventario en Buenaventura o Cali, con acta y foto.',
      },
      {
        foto: '/intro/empaque.webp',
        foco: '50% 25%',
        dato: 'Despacho desde $6.000',
        titulo: 'Tú vendes, nosotros despachamos',
        texto: 'Desde una sola unidad, hasta la puerta de tu cliente.',
      },
    ],
  },
};

export function servicioDeRuta(ruta: string, consulta: string): string | null {
  if (ruta === '/') return 'inicio';
  if (ruta === '/cali') return 'cali';
  if (ruta === '/cali/encomienda') return 'encomienda';
  if (ruta === '/masiva') return 'masiva';
  if (ruta === '/logistica') return 'logistica';
  if (ruta === '/mandados') return 'mandado';
  if (ruta === '/mensajeria') return 'mensajeria';
  if (ruta === '/pedir') {
    const tipo = new URLSearchParams(consulta).get('tipo');
    if (tipo === 'mandado' || tipo === 'domicilio' || tipo === 'mensajeria') return tipo;
  }
  return null;
}

const clave = (id: string) => `domix_intro3_${id}`;
const visto = (id: string) => {
  try {
    return localStorage.getItem(clave(id)) === '1';
  } catch {
    return true;
  }
};

/** La primera vez que se abre un servicio, lo explica en pocas pantallas. */
export function Introduccion() {
  const { pathname, search } = useLocation();
  const id = servicioDeRuta(pathname, search);
  // El tipo llega en la consulta y la pantalla la puede limpiar: se recuerda al entrar.
  const [abierto, setAbierto] = useState<string | null>(null);
  const [ruta, setRuta] = useState('');
  if (ruta !== pathname + search) {
    setRuta(pathname + search);
    if (id && !visto(id)) setAbierto(id);
    else if (
      abierto &&
      servicioDeRuta(pathname, '') !== servicioDeRuta(ruta.split('?')[0] ?? '', '')
    )
      setAbierto(null);
  }
  if (!abierto) return null;
  const { paginas, accion } = INTRO[abierto]!;
  return (
    <Onboarding
      key={abierto}
      id={abierto}
      paginas={paginas}
      accion={accion}
      cerrar={() => {
        try {
          localStorage.setItem(clave(abierto), '1');
        } catch {
          /* sin almacenamiento */
        }
        setAbierto(null);
      }}
    />
  );
}
