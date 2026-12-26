import { copFormatter } from '@domix/core';
import { ArrowRight, BellRing } from 'lucide-react';
import { horaCorta, useAhora, useBloques, type Bloque } from './cali';
import styles from './Salidas.module.css';

const partes = (ms: number) => {
  const [h, ...resto] = horaCorta(new Date(ms).toISOString()).split(/\s/);
  return { h, m: resto.join(' ').replace(/\s/g, '') };
};

/** Próximas salidas para el inicio, tipo tiquete, con el carro que tomó el turno. */
export function Salidas({
  origen,
  dia,
  onReservar,
  onAvisar,
}: {
  origen: string;
  dia: string;
  onReservar: (b: Bloque) => void;
  onAvisar: (b: Bloque) => void;
}) {
  const ahora = useAhora();
  const { bloques, cargando, error } = useBloques(origen, dia, ahora);
  const conCarro = bloques.filter((b) => b.salida);
  const sinCarro = bloques.filter((b) => !b.salida);
  const vacias = sinCarro.slice(0, 2);

  if (cargando)
    return (
      <div className={styles.lista} aria-label="Buscando salidas">
        {[0, 1, 2].map((i) => (
          <div key={i} className={`cargando ${styles.hueco}`} />
        ))}
      </div>
    );

  return (
    <div className={styles.lista}>
      {error ? <p className={styles.nota}>Sin conexión. Reintentamos en unos segundos.</p> : null}
      {conCarro.slice(0, 2).map((b) => {
        const s = b.salida!;
        const p = partes(b.hora);
        const lleno = b.libres === 0;
        return (
          <button
            key={s.id}
            type="button"
            className={styles.tiquete}
            disabled={lleno}
            onClick={() => onReservar(b)}
          >
            <span className={styles.hora}>
              <b>{p.h}</b>
              <small>{p.m}</small>
            </span>
            <span className={styles.datos}>
              <b>{s.conductor ?? 'Domix'}</b>
              <small>{[s.modelo ?? 'Placa blanca', s.placa].filter(Boolean).join(' · ')}</small>
              <i className={styles.puestos}>
                {Array.from({ length: s.puestos_totales }, (_, i) => (
                  <s key={i} data-on={i >= b.libres || undefined} />
                ))}
                <em data-poco={b.libres === 1 || undefined}>
                  {lleno ? 'Lleno' : b.libres === 1 ? 'Último puesto' : `${b.libres} puestos`}
                </em>
              </i>
            </span>
            <span className={styles.pago}>
              <b>{copFormatter(b.precio)}</b>
              {lleno ? null : (
                <span>
                  Elegir <ArrowRight size={14} aria-hidden="true" />
                </span>
              )}
            </span>
          </button>
        );
      })}
      {vacias.length ? (
        <div className={styles.vacias}>
          {vacias.map((b) => {
            const p = partes(b.hora);
            return (
              <button key={b.hora} type="button" onClick={() => onAvisar(b)}>
                <b>
                  {p.h} <small>{p.m}</small>
                </b>
                <span>Esperando carro</span>
                <em>
                  <BellRing size={14} aria-hidden="true" /> Avísame
                </em>
              </button>
            );
          })}
        </div>
      ) : null}
      {!bloques.length ? (
        <p className={styles.nota}>Por hoy ya salieron todos. Mira las salidas de mañana.</p>
      ) : null}
    </div>
  );
}
