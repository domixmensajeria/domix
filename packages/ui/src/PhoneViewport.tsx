import type { ReactNode } from 'react';
import styles from './PhoneViewport.module.css';

/** Contenedor de pantallas móviles: permite scroll táctil natural en celular y marco elevado en escritorio. */
export function PhoneViewport({ children }: { children: ReactNode }) {
  return (
    <div className={styles.viewport}>
      <div className={styles.frame} data-domix-phone="1">
        {children}
      </div>
    </div>
  );
}
