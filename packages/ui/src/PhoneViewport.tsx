import type { ReactNode } from 'react';
import styles from './PhoneViewport.module.css';

/** Contenedor de pantallas móviles: ocupa 100dvh en celular y se centra (sin carcasa) en pantallas grandes. */
export function PhoneViewport({ children }: { children: ReactNode }) {
  return (
    <div className={styles.viewport}>
      <div className={styles.frame}>{children}</div>
    </div>
  );
}
