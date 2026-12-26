import { Bandera, sonar } from '@domix/ui';
import { Moon, Sun } from 'lucide-react';
import { ponerIdioma, useIdioma } from './idioma';
import { ponerTema, useTema } from './tema';
import styles from './Ajustes.module.css';

/**
 * Idioma (bandera) y tema (sol o luna), siempre a un toque.
 * Con `movil` se esconde en pantalla grande, donde ya están en la barra de arriba.
 */
export function Ajustes({
  movil = false,
  esquina = false,
}: {
  movil?: boolean;
  /** Flota arriba a la derecha, para pantallas sin encabezado. */
  esquina?: boolean;
}) {
  const tema = useTema();
  const idioma = useIdioma();
  const noche = tema === 'noche';
  const en = idioma === 'en';
  return (
    <div className={styles.par} data-movil={movil || undefined} data-esquina={esquina || undefined}>
      <button
        type="button"
        translate="no"
        aria-label={en ? 'Cambiar a español' : 'Switch to English'}
        onClick={() => {
          sonar('toque');
          void ponerIdioma(en ? 'es' : 'en');
        }}
      >
        <span className={styles.bandera} key={idioma}>
          <Bandera pais={en ? 'US' : 'CO'} />
        </span>
      </button>
      <button
        type="button"
        aria-label={noche ? 'Usar modo claro' : 'Usar modo oscuro'}
        onClick={() => {
          sonar('toque');
          ponerTema(noche ? 'claro' : 'noche');
        }}
      >
        <span key={tema} className={styles.giro}>
          {noche ? <Sun size={17} strokeWidth={1.9} /> : <Moon size={17} strokeWidth={1.9} />}
        </span>
      </button>
    </div>
  );
}
