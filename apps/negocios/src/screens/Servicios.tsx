import {
  DEFAULT_PER_SERVICE,
  DEFAULT_TARIFA_ENCOMIENDA_CALI,
  PRECIO_PUESTO_REFERENCIA,
  copFormatter,
  liquidacionPuestoCali,
} from '@domix/core';
import { appUrl } from '@domix/core/links';
import {
  img_ba504eb2,
  img_f2f43f45,
  img_f56f6ab7,
  ico_envios,
  ico_viajes,
  ico_pedidos,
} from '@domix/assets';
import { ArrowUpRight } from 'lucide-react';
import styles from './Servicios.module.css';

const cali = liquidacionPuestoCali(PRECIO_PUESTO_REFERENCIA);

/** Los mismos seis servicios de la app, con sus iconos y precios. */
const SERVICIOS = [
  {
    nombre: 'Domicilios',
    texto: 'Comida, farmacia y compras de tu barrio.',
    precio: `Desde ${copFormatter(DEFAULT_PER_SERVICE.domicilio.baseFare)}`,
    foto: 'domi-moto',
    icono: img_ba504eb2,
    ruta: '/pedir?tipo=domicilio',
  },
  {
    nombre: 'Mandados',
    texto: 'Compras, filas, EPS y diligencias.',
    precio: `Base ${copFormatter(DEFAULT_PER_SERVICE.mandado.baseFare)}`,
    foto: 'mercado',
    icono: img_f2f43f45,
    ruta: '/pedir?tipo=mandado',
  },
  {
    nombre: 'Viajes a Cali',
    texto: `Elige tu puesto y apártalo con ${copFormatter(cali.abono30)}.`,
    precio: copFormatter(cali.precio),
    foto: 'pasajera',
    icono: ico_viajes,
    ruta: '/cali',
  },
  {
    nombre: 'Distribución',
    texto: 'De 1 a 60 entregas en una sola ruta.',
    precio: 'Desde $4.000 por punto',
    foto: 'reparto',
    icono: img_f56f6ab7,
    ruta: '/masiva',
  },
  {
    nombre: 'Encomiendas a Cali',
    texto: 'Cotizas por medidas y peso.',
    precio: `Desde ${copFormatter(DEFAULT_TARIFA_ENCOMIENDA_CALI.baseMinima)}`,
    foto: 'encomienda',
    icono: ico_envios,
    ruta: '/cali/encomienda',
  },
  {
    nombre: 'Bodega y logística',
    texto: '3 niveles B2B: guardas inventario y despachas desde 1 venta.',
    precio: 'Desde $1.000 por unidad',
    foto: 'bodega',
    icono: ico_pedidos,
    ruta: '/logistica',
  },
];

export function Servicios() {
  return (
    <section id="servicios" className={styles.seccion}>
      <h2>Lo de todos los días, resuelto</h2>
      <div className={styles.rejilla}>
        {SERVICIOS.map((s) => (
          <a
            key={s.nombre}
            href={appUrl('cliente', s.ruta)}
            className={styles.tarjeta}
            data-track-event="ViewContent"
            data-track-label={s.nombre}
          >
            <img
              src={`/fotos/${s.foto}.webp`}
              alt=""
              loading="lazy"
              decoding="async"
              className={styles.foto}
            />
            <img src={s.icono} alt="" loading="lazy" decoding="async" className={styles.icono} />
            <div>
              <h3>{s.nombre}</h3>
              <p>{s.texto}</p>
              <span>{s.precio}</span>
            </div>
            <i>
              <ArrowUpRight size={20} aria-hidden="true" />
            </i>
          </a>
        ))}
      </div>
    </section>
  );
}
