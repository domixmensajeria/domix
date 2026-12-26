import {
  ico_distribucion,
  ico_mandados,
  ico_envios,
  ico_viajes,
  ico_pedidos,
  ico_domicilios,
  ico_mensajeria,
} from '@domix/assets';
import { VideoAmbiente } from '@domix/ui';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router';
import { BarraFlotante } from '../lib/BarraFlotante';
import { IconoVivo } from '@domix/ui/icono-vivo';
import { usePrecioCali } from '../lib/cali';
import { Ajustes } from '../lib/Ajustes';
import styles from './Servicios.module.css';

const LISTA = [
  {
    a: '/pedir?tipo=domicilio',
    n: 'Domicilios',
    d: 'Comida, farmacia, compras',
    p: '$6.000',
    img: ico_domicilios,
  },
  {
    a: '/mandados',
    n: 'Mandados',
    d: 'Filas, pagos y vueltas',
    p: '$5.000',
    img: ico_mandados,
    vivo: 'mandados',
  },
  {
    a: '/mensajeria',
    n: 'Mensajería',
    d: 'Sobres y firmas',
    p: '$6.000',
    img: ico_mensajeria,
  },
  { a: '/cali', n: 'Viajes a Cali', d: 'Cada 35 minutos', p: '', img: ico_viajes },
  {
    a: '/cali/encomienda',
    n: 'Paquete a Cali',
    d: 'Sale todos los días',
    p: '$26.000',
    img: ico_envios,
  },
  {
    a: '/masiva',
    n: 'Distribución',
    d: 'Muchas entregas juntas',
    p: '$4.000',
    img: ico_distribucion,
    vivo: 'distribucion',
  },
  { a: '/logistica', n: 'Bodega', d: 'Guarda y despacha', p: '$1.000', img: ico_pedidos },
] as const;

export function Servicios() {
  const cali = usePrecioCali();
  return (
    <div className={styles.pantalla}>
      <header className={styles.cabeza}>
        <Link to="/" aria-label="Volver">
          <ArrowLeft size={19} aria-hidden="true" />
        </Link>
        <h1>Servicios</h1>
        <Ajustes movil />
      </header>
      <div className={styles.rejilla}>
        <div className={styles.ambiente}>
          <VideoAmbiente src="/video/servicios.mp4" foto="/video/servicios.webp" />
        </div>
        {LISTA.map((s) => (
          <Link key={s.a} to={s.a} className={styles.tarjeta}>
            <b>{s.n}</b>
            <small>{s.d}</small>
            <em>
              {s.p ? `Desde ${s.p}` : cali} <ArrowUpRight size={14} aria-hidden="true" />
            </em>
            <span>
              {'vivo' in s ? <IconoVivo cual={s.vivo} img={s.img} /> : <img src={s.img} alt="" />}
            </span>
          </Link>
        ))}
      </div>
      <BarraFlotante />
    </div>
  );
}
