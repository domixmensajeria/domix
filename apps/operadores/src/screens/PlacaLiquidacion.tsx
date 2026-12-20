import { copFormatter } from '@domix/core/format';
import { liquidacionPuestoCali, PRECIO_PUESTO_REFERENCIA } from '@domix/core/pricing';
import { Link } from 'react-router';
import s from '../lib/app.module.css';
import { Marco } from '../lib/Marco';
import { type SalidaConductor, useMisSalidas } from '../lib/placa';
import c from './PlacaLiquidacion.module.css';

const subieron = (x: SalidaConductor) => x.pasajeros.filter((p) => p.estado === 'abordado').length;
const ganado = (x: SalidaConductor) => subieron(x) * Number(x.ganancia_por_pasajero ?? 0);

export function PlacaLiquidacion() {
  const { datos } = useMisSalidas();
  const salidas = datos?.salidas ?? [];
  const liq = liquidacionPuestoCali(
    salidas.find((x) => x.precio > 0)?.precio ?? PRECIO_PUESTO_REFERENCIA,
  );
  const envio = liq.abono30 - liq.comisionDomix;
  // El saldo lo cobra el conductor al subir: Domix solo le envía el abono menos la comisión.
  const porEnviar = salidas
    .filter((x) => x.estado === 'completada' && !x.liquidacion_conductor_pagada)
    .reduce((t, x) => t + subieron(x) * envio, 0);
  const partes = [
    { n: 'Te pagan al subir', v: liq.saldo70, k: 'a' },
    { n: 'Te enviamos en 48 h', v: envio, k: 'b' },
    { n: 'Domix, 10%', v: liq.comisionDomix, k: 'c' },
  ];

  return (
    <Marco>
      <div role="main" className={s.hoja}>
        <h1 className={s.titulo}>Pagos</h1>
        <div className={s.dos}>
          <div className={s.col}>
            <section className={`${s.foto} ${c.saldo}`}>
              <img src="/fotos/carretera.webp" alt="" style={{ objectPosition: '50% 42%' }} />
              <span>Domix te envía</span>
              <div className={s.cifra}>{datos ? copFormatter(porEnviar) : '—'}</div>
              <p>a tu cuenta registrada, antes de 48 horas</p>
            </section>
            <section className={`${s.caja} ${c.puesto}`}>
              <div className={s.fila}>
                <h2 className={s.h2}>De cada puesto de {copFormatter(liq.precio)}</h2>
              </div>
              <div className={c.barra} aria-hidden="true">
                {partes.map((p) => (
                  <i key={p.k} data-k={p.k} style={{ flexGrow: p.v }} />
                ))}
              </div>
              {partes.map((p) => (
                <div key={p.k} className={s.fila}>
                  <span>
                    <i data-k={p.k} /> {p.n}
                  </span>
                  <b>{copFormatter(p.v)}</b>
                </div>
              ))}
              <div className={`${s.fila} ${c.tuyo}`}>
                <span>Para ti</span>
                <b>{copFormatter(liq.conductorNeto)}</b>
              </div>
            </section>
          </div>
          <div className={s.col}>
            <h2 className={s.h2}>Tus viajes</h2>
            {datos && salidas.length === 0 ? (
              <div className={s.foto}>
                <img src="/fotos/equipaje.webp" alt="" style={{ objectPosition: '50% 22%' }} />
                <b>Todavía no tienes viajes</b>
                <p>Publica una salida y aquí verás lo que ganas en cada una.</p>
                <Link to="/cali/programar" className={s.boton} style={{ marginTop: 10 }}>
                  Publicar una salida
                </Link>
              </div>
            ) : null}
            {salidas.length ? (
              <div className={s.lista}>
                {salidas.map((x) => (
                  <div key={x.id} className={s.item}>
                    <i>
                      <img src="/fotos/camioneta.webp" alt="" />
                    </i>
                    <div>
                      <b>A {x.destino}</b>
                      <small>
                        {new Date(x.hora).toLocaleString('es-CO', {
                          weekday: 'short',
                          day: 'numeric',
                          hour: 'numeric',
                          minute: '2-digit',
                        })}
                        {' · '}
                        {subieron(x)} de {x.pasajeros.length} a bordo
                      </small>
                    </div>
                    <div className={c.valor}>
                      <b>{copFormatter(ganado(x))}</b>
                      <small>
                        {x.liquidacion_conductor_pagada
                          ? 'Pagado'
                          : x.estado === 'completada'
                            ? 'Por enviar'
                            : 'Al terminar'}
                      </small>
                    </div>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </Marco>
  );
}
