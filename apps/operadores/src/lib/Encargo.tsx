import { copFormatter } from '@domix/core/format';
import s from './app.module.css';
import type { Job } from './jobs';

/** El teléfono de quien recibe no se muestra: se habla con quien pidió, por la app. */
const sinTelefonos = (t: string) =>
  t
    .replace(/\s*\(\+?\d[\d\s.-]{7,}\)/g, '')
    .replace(/\+?\d[\d\s.-]{7,}\d/g, '')
    .replace(/[·,:]\s*(?=[·,.]|$)/g, '');

/** Lo que pidió el cliente, con sus palabras, y la plata que mueve el servicio. */
export function Encargo({ j, corto = false }: { j: Job; corto?: boolean }) {
  const compra = Number(j.price_breakdown?.compra_estimada ?? 0);
  if (corto)
    return j.description ? <p className={s.encargoCorto}>{sinTelefonos(j.description)}</p> : null;
  return (
    <section className={s.encargo}>
      <h2>{j.service_type === 'mandado' ? 'Qué necesita' : 'Qué llevas'}</h2>
      <p>
        {(j.description && sinTelefonos(j.description)) ||
          'El cliente no dejó detalle. Escríbele antes de salir.'}
      </p>
      {j.instrucciones_detalladas && j.instrucciones_detalladas !== j.description ? (
        <small>{sinTelefonos(j.instrucciones_detalladas)}</small>
      ) : null}
      <dl>
        <div>
          <dt>Valor del servicio</dt>
          <dd>{copFormatter(j.price)}</dd>
        </div>
        {compra > 0 ? (
          <div>
            <dt>Compra aproximada, aparte</dt>
            <dd>{copFormatter(compra)}</dd>
          </div>
        ) : null}
      </dl>
    </section>
  );
}
