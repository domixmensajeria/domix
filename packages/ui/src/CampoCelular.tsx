import { useEffect, useId, useRef, useState } from 'react';
import { Bandera } from './Banderas';
import styles from './CampoCelular.module.css';

const PAISES: Array<[codigo: string, pais: string, nombre: string]> = [
  ['+57', 'CO', 'Colombia'],
  ['+1', 'US', 'EE. UU. y Canadá'],
  ['+34', 'ES', 'España'],
  ['+52', 'MX', 'México'],
  ['+593', 'EC', 'Ecuador'],
  ['+507', 'PA', 'Panamá'],
  ['+58', 'VE', 'Venezuela'],
  ['+51', 'PE', 'Perú'],
  ['+56', 'CL', 'Chile'],
  ['+54', 'AR', 'Argentina'],
  ['+55', 'BR', 'Brasil'],
  ['+506', 'CR', 'Costa Rica'],
  ['+44', 'GB', 'Reino Unido'],
  ['+33', 'FR', 'Francia'],
  ['+49', 'DE', 'Alemania'],
  ['+39', 'IT', 'Italia'],
];

/** Celular con indicativo. Colombia se guarda sin prefijo; los demás países, como +código y número. */
export function CampoCelular({
  etiqueta,
  value,
  onChange,
  oscuro = false,
}: {
  etiqueta: string;
  value: string;
  onChange: (v: string) => void;
  oscuro?: boolean;
}) {
  const id = useId();
  const caja = useRef<HTMLDivElement>(null);
  const [abierto, setAbierto] = useState(false);
  // Un número extranjero guardado llega sin el «+».
  const completo = /^\d{11,15}$/.test(value) ? `+${value}` : value;
  const actual = PAISES.find(([c]) => c !== '+57' && completo.startsWith(c)) ?? PAISES[0]!;
  const [codigo, pais] = actual;
  const numero = completo.replace(codigo, '').replace(/\D/g, '');
  const unir = (c: string, n: string) => (c === '+57' ? n : `${c}${n}`);

  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: Event) => {
      if (!caja.current?.contains(e.target as Node)) setAbierto(false);
    };
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && setAbierto(false);
    document.addEventListener('pointerdown', fuera);
    document.addEventListener('keydown', tecla);
    return () => {
      document.removeEventListener('pointerdown', fuera);
      document.removeEventListener('keydown', tecla);
    };
  }, [abierto]);

  return (
    <div className={`${styles.campo} ${oscuro ? styles.oscuro : ''}`} ref={caja}>
      <label htmlFor={id}>{etiqueta}</label>
      <div className={styles.caja}>
        <button
          type="button"
          className={styles.indicativo}
          aria-label={`Indicativo ${codigo}`}
          aria-expanded={abierto}
          onClick={() => setAbierto((a) => !a)}
        >
          <Bandera pais={pais} />
          {codigo}
          <span aria-hidden="true">▾</span>
        </button>
        <input
          id={id}
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          placeholder="300 123 4567"
          value={numero}
          onChange={(e) => {
            let n = e.target.value.replace(/\D/g, '');
            // El autocompletado del teléfono suele traer el 57 delante.
            if (codigo === '+57' && /^573\d{9}$/.test(n)) n = n.slice(2);
            onChange(unir(codigo, n.slice(0, codigo === '+57' ? 10 : 14)));
          }}
        />
      </div>
      {abierto ? (
        <ul className={styles.lista}>
          {PAISES.map(([c, p, nombre]) => (
            <li key={c}>
              <button
                type="button"
                onClick={() => {
                  onChange(unir(c, numero));
                  setAbierto(false);
                }}
              >
                <Bandera pais={p} />
                <span>{nombre}</span>
                <b>{c}</b>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
