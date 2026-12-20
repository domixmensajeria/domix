import { pide_carrito, pide_carro, pide_moto, pide_repartidor } from '@domix/assets';
import { Link } from 'react-router';
import styles from './PideAhora.module.css';

const ITEMS = [
  { a: '/pedir?tipo=domicilio', nombre: 'Domicilios', img: pide_moto, bg: '#FFF3E6' },
  { a: '/pedir?tipo=mandado', nombre: 'Mandados', img: pide_carrito, bg: '#EDF6E8' },
  { a: '/cali', nombre: 'Viajes a Cali', img: pide_carro, bg: '#EAF2FC' },
  { a: '/masiva', nombre: 'Distribución', img: pide_repartidor, bg: '#F6F0E4' },
];

export function PideAhora({ ancha = false }: { ancha?: boolean }) {
  return (
    <div className={ancha ? `${styles.fila} ${styles.ancha}` : styles.fila} role="navigation" aria-label="Servicios principales">
      {ITEMS.map((t) => (
        <Link key={t.a} to={t.a} className={styles.item}>
          <span className={styles.icono} style={{ background: t.bg }}>
            <img src={t.img} alt="" />
          </span>
          <b>{t.nombre}</b>
        </Link>
      ))}
    </div>
  );
}
