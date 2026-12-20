import { pide_carrito, pide_carro, pide_moto, pide_repartidor } from '@domix/assets';
import { Link } from 'react-router';
import styles from './PideAhora.module.css';

const TARJETAS = [
  { a: '/pedir?tipo=domicilio', nombre: 'Domicilios', detalle: 'desde $6.000', img: pide_moto, clase: 'domicilios', boton: 'Pedir ahora' },
  { a: '/masiva', nombre: 'Distribución', detalle: 'Masiva B2B $4.000', img: pide_repartidor, clase: 'distribucion' },
  { a: '/pedir?tipo=mandado', nombre: 'Mandados', detalle: 'desde $5.000', img: pide_carrito, clase: 'mandados' },
  { a: '/cali', nombre: 'Viajes a Cali', detalle: '$70.000 puesto', img: pide_carro, clase: 'cali', boton: 'Elige tu puesto' },
];

export function PideAhora({ ancha = false }: { ancha?: boolean }) {
  return (
    <div className={ancha ? `${styles.rejilla} ${styles.ancha}` : styles.rejilla}>
      {TARJETAS.map((t) => (
        <Link key={t.a} to={t.a} className={`${styles.tarjeta} ${styles[t.clase]}`}>
          <b>{t.nombre}</b>
          <small>{t.detalle}</small>
          {t.boton ? <em>{t.boton}</em> : null}
          <img src={t.img} alt="" />
        </Link>
      ))}
    </div>
  );
}
