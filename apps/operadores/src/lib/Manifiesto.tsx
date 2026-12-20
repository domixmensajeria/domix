import { telIntl } from '@domix/core/format';
import { caliEquipajesSalida } from '@domix/api';
import { copFormatter, EQUIPAJE_CALI, textoEquipaje, type Equipaje } from '@domix/core';
import { MessageCircle, Phone } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { SalidaConductor } from './placa';
import styles from './Manifiesto.module.css';

type Extra = Record<string, { detalle: Equipaje; nota: string | null }>;

/** Hoja de viaje: qué lleva cada pasajero, cuánto cobrar y cómo contactarlo. */
export function Manifiesto({
  salida,
  resaltado,
  onAbordar,
}: {
  salida: SalidaConductor;
  resaltado: number | null;
  onAbordar: (codigo: string) => void;
}) {
  const [extra, setExtra] = useState<Extra>({});
  const codigos = salida.pasajeros.map((p) => p.codigo).join();
  useEffect(() => {
    let vivo = true;
    void caliEquipajesSalida(salida.id).then(({ data }) => {
      if (vivo && data && typeof data === 'object') setExtra(data as Extra);
    });
    return () => {
      vivo = false;
    };
  }, [salida.id, codigos]);

  const baul: Equipaje = {};
  for (const p of salida.pasajeros) {
    for (const a of EQUIPAJE_CALI) {
      const n = extra[p.codigo]?.detalle?.[a.id];
      if (n) baul[a.id] = (baul[a.id] ?? 0) + n;
    }
  }
  const total = textoEquipaje(baul);

  return (
    <div className={styles.hoja}>
      {total.length ? <p className={styles.lleva}>En el carro van: {total.join(' · ')}</p> : null}
      {salida.pasajeros.map((p) => {
        const on = p.estado === 'abordado';
        const e = extra[p.codigo];
        const cosas = textoEquipaje(e?.detalle);
        const tel = telIntl(p.telefono);
        return (
          <article
            key={p.codigo}
            className={styles.pasajero}
            data-on={on}
            data-resaltado={resaltado === p.puesto}
          >
            <header>
              <i>{p.puesto}</i>
              <div>
                <b>{p.nombre}</b>
                <span>
                  {p.puesto === 1 ? 'Adelante' : 'Atrás'} · {p.codigo}
                </span>
              </div>
              <strong>{on ? 'A bordo' : copFormatter(Number(p.saldo ?? 0))}</strong>
            </header>
            <p>
              {(cosas.length
                ? cosas
                : [
                    p.equipaje && p.equipaje !== 'ninguno'
                      ? `Equipaje ${p.equipaje}`
                      : 'Sin equipaje',
                  ]
              ).map((t) => (
                <em key={t}>{t}</em>
              ))}
              {p.metodo_pago ? (
                <em>{p.metodo_pago === 'wompi' ? 'Abonó por Wompi' : `Paga: ${p.metodo_pago}`}</em>
              ) : null}
            </p>
            {e?.nota ? <blockquote>{e.nota}</blockquote> : null}
            <footer>
              <a href={`tel:${tel}`} aria-label={`Llamar a ${p.nombre}`}>
                <Phone size={20} aria-hidden="true" />
              </a>
              <a
                href={`https://wa.me/${tel.slice(1)}`}
                target="_blank"
                rel="noreferrer"
                aria-label={`WhatsApp de ${p.nombre}`}
              >
                <MessageCircle size={20} aria-hidden="true" />
              </a>
              <button type="button" disabled={on} onClick={() => onAbordar(p.codigo)}>
                {on ? 'Validado' : 'Cobré y subió'}
              </button>
            </footer>
          </article>
        );
      })}
    </div>
  );
}
