import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import e from '../screens/Empresa.module.css';
import s from './app.module.css';
import { FotoPaso, type Toma } from './Escena';
import { Marco, type AccionMarco } from './Marco';

/** Una pregunta por pantalla: el botón de seguir vive en el menú flotante. */
export function Pasos({
  paso,
  total,
  titulo,
  ayuda,
  onVolver,
  accion,
  error,
  fotos,
  children,
}: {
  paso: number;
  total: number;
  titulo: string;
  ayuda?: string;
  onVolver: () => void;
  accion: AccionMarco;
  error?: string | null;
  /** Una por paso. */
  fotos: readonly Toma[];
  children: ReactNode;
}) {
  return (
    <Marco accion={accion}>
      <div role="main" className={`${s.hoja} ${e.asistente}`}>
        <form
          className={e.paso}
          noValidate
          onSubmit={(x) => {
            x.preventDefault();
            if (!accion.disabled) accion.onClick();
          }}
        >
          <header>
            <button type="button" aria-label="Volver" onClick={onVolver} className={s.redondo}>
              <ArrowLeft size={20} aria-hidden="true" />
            </button>
            <ol aria-label={`Paso ${paso} de ${total}`}>
              {Array.from({ length: total }, (_, i) => (
                <li key={i} data-hecho={i < paso || undefined} />
              ))}
            </ol>
          </header>
          <div key={paso} className={e.cuerpo}>
            <h1 className={s.titulo}>{titulo}</h1>
            {ayuda ? <p className={s.suave}>{ayuda}</p> : null}
            {children}
            {error ? (
              <p role="alert" className={s.error}>
                {error}
              </p>
            ) : null}
            <button type="submit" hidden aria-hidden="true" tabIndex={-1} />
          </div>
        </form>
        <div className={e.fotos}>
          <FotoPaso fotos={fotos} paso={paso} />
        </div>
      </div>
    </Marco>
  );
}

/** Más y menos, con el número escribible. */
export function Cantidad({
  n,
  max = 99999,
  etiqueta,
  onCambiar,
}: {
  n: number;
  max?: number;
  etiqueta: string;
  onCambiar: (n: number) => void;
}) {
  const poner = (v: number) => onCambiar(Math.max(0, Math.min(max, v)));
  return (
    <span className={e.cantidad}>
      <button type="button" aria-label={`Quitar ${etiqueta}`} onClick={() => poner(n - 1)}>
        −
      </button>
      <input
        inputMode="numeric"
        aria-label={`Unidades de ${etiqueta}`}
        value={n}
        onFocus={(x) => x.target.select()}
        onChange={(x) => poner(Number(x.target.value.replace(/\D/g, '')) || 0)}
      />
      <button type="button" aria-label={`Agregar ${etiqueta}`} onClick={() => poner(n + 1)}>
        +
      </button>
    </span>
  );
}
