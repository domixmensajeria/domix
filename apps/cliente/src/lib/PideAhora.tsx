import { ico_distribucion, ico_domicilios, ico_mandados, ico_viajes } from '@domix/assets';
import { sonar } from '@domix/ui';
import { Link } from 'react-router';
import { IconoVivo } from '@domix/ui/icono-vivo';
import { usePrecioCali } from './cali';
import styles from './PideAhora.module.css';

const ITEMS = [
  { a: '/pedir?tipo=domicilio', nombre: 'Domicilios', precio: '$6.000', img: ico_domicilios },
  {
    a: '/pedir?tipo=mandado',
    nombre: 'Mandados',
    precio: '$5.000',
    img: ico_mandados,
    vivo: 'mandados',
  },
  { a: '/cali', nombre: 'Viajes a Cali', precio: '', img: ico_viajes },
  {
    a: '/masiva',
    nombre: 'Distribución',
    precio: '$4.000',
    img: ico_distribucion,
    vivo: 'distribucion',
  },
] as const;

/** Los cuatro servicios en círculos; dos de ellos se arman solos al llegar. */
export function PideAhora() {
  const cali = usePrecioCali();
  return (
    <div className={styles.fila} role="navigation" aria-label="Servicios principales">
      {ITEMS.map((t) => (
        <Link key={t.a} to={t.a} className={styles.item} onClick={() => sonar('toque')}>
          <span className={styles.icono}>
            {'vivo' in t ? <IconoVivo cual={t.vivo} img={t.img} /> : <img src={t.img} alt="" />}
          </span>
          <b>{t.nombre}</b>
          <span className={styles.precio}>{t.precio || cali}</span>
        </Link>
      ))}
    </div>
  );
}
