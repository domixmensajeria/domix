import { Link } from 'react-router';
import styles from './PideAhora.module.css';

const ITEMS = [
  { a: '/pedir?tipo=domicilio', nombre: 'Domicilios', precio: '$6.000', img: '/icons-v2/domicilios.webp' },
  { a: '/pedir?tipo=mandado', nombre: 'Mandados', precio: '$5.000', img: '/icons-v2/mandados.webp' },
  { a: '/cali', nombre: 'Viajes a Cali', precio: '$70.000', img: '/icons-v2/viajes-cali.webp' },
  { a: '/masiva', nombre: 'Distribución', precio: '$4.000', img: '/icons-v2/distribucion.webp' },
];

export function PideAhora({ ancha = false }: { ancha?: boolean }) {
  return (
    <div className={ancha ? `${styles.fila} ${styles.ancha}` : styles.fila} role="navigation" aria-label="Servicios principales">
      {ITEMS.map((t) => (
        <Link key={t.a} to={t.a} className={styles.item}>
          <span className={styles.icono}>
            <img src={t.img} alt="" />
          </span>
          <b>{t.nombre}</b>
          <span className={styles.precio}>{t.precio}</span>
        </Link>
      ))}
    </div>
  );
}
