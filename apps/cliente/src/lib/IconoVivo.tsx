import { ico_distribucion, ico_mandados } from '@domix/assets';
import { useEffect, useState, type CSSProperties } from 'react';
import styles from './IconoVivo.module.css';

/* Cada pieza es la misma imagen recortada: al armarse queda idéntica al ícono quieto. */
const PIEZAS = {
  mandados: {
    img: ico_mandados,
    // De atrás hacia adelante: salen de la canasta y vuelven a su sitio.
    sueltas: [
      '32% 21%,41% 19%,50.5% 21%,51% 32%,44% 36%,33% 34%',
      '44% 20%,45% 15%,50% 13%,53% 10%,59% 10.5%,60% 15%,68% 13%,72% 11%,78% 10%,85% 13%,85% 21%,80% 29%,72% 31%,62% 38%,50% 34%',
      '9% 28%,14% 17%,27% 16%,33% 26%,34% 36%,28% 44%,20% 43%,11% 38%',
      '71% 30%,80% 25%,93% 25%,93% 30%,89% 32%,90% 38%,76% 42%,71% 38%',
      '26.5% 38%,32% 33%,42% 32%,48% 40%,46.5% 48.5%,38% 48.5%,28% 44%',
      '45% 35%,54% 29.5%,64% 33%,67.5% 42%,60% 45%,51% 48%,46% 47%',
    ],
    frente:
      '0 34%,5% 34%,9.5% 36.5%,11.5% 38.5%,22% 43%,34% 47%,41% 48.4%,48% 47.4%,60% 44%,67.5% 42.4%,68.6% 41.8%,63% 22%,61% 18.5%,55% 15%,42% 12%,38% 12%,35.6% 16.5%,34% 23%,30.4% 24.4%,32% 14%,37% 9%,42% 8%,55% 10.6%,64% 14.4%,67.5% 20%,73% 41%,89% 37%,95% 33%,100% 34%,100% 100%,0 100%',
  },
  distribucion: {
    img: ico_distribucion,
    sueltas: [
      '7% 39.8%,32% 46.4%,32% 70.9%,8% 63.6%',
      '75.2% 46.4%,92.6% 38%,92% 60.2%,75.2% 69%',
      '31.8% 47.4%,56.8% 55%,75.2% 46.2%,75.2% 70%,57% 80.2%,31.8% 71.4%',
      '5.6% 15%,25.6% 8.6%,49% 14.4%,31.6% 21%,31.6% 46.4%,7% 39.8%',
      '43% 13%,56% 11.6%,68% 7.8%,94% 13.4%,92.8% 38%,75.6% 45.4%,75.8% 20.8%,49% 14.4%',
      '31.4% 21.6%,48.8% 14.2%,76.2% 21%,75.4% 45.8%,56.8% 54.8%,31.6% 47.4%',
    ],
    frente: '0 61%,8% 63.6%,32% 71%,57% 80.2%,75.2% 70%,92% 60.2%,100% 58%,100% 100%,0 100%',
  },
} as const;

/** Ícono 3D que se arma al llegar (unos 3 segundos) y repite el gesto de vez en cuando. */
export function IconoVivo({ cual }: { cual: keyof typeof PIEZAS }) {
  const p = PIEZAS[cual];
  const [vuelta, setVuelta] = useState(0);
  const [lista, setLista] = useState(false);
  useEffect(() => {
    const t = window.setInterval(() => {
      if (!document.hidden) setVuelta((n) => n + 1);
    }, 11000);
    return () => window.clearInterval(t);
  }, []);
  const pieza = (corte: string, i: number) => (
    <img
      key={i}
      src={p.img}
      alt=""
      style={{ clipPath: `polygon(${corte})`, '--i': i } as CSSProperties}
    />
  );
  return (
    <span className={styles.vivo} data-cual={cual} data-lista={lista || undefined} key={vuelta}>
      {p.sueltas.map(pieza)}
      <img
        src={p.img}
        alt=""
        className={styles.frente}
        style={{ clipPath: `polygon(${p.frente})` }}
        onLoad={() => setLista(true)}
      />
    </span>
  );
}
