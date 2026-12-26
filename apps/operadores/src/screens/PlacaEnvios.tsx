import { caliEncomiendasLibres, caliTomarEncomienda, type EncomiendaLibre } from '@domix/api/rpcs';
import { escucharVivo } from '@domix/api/vivo';
import { copFormatter } from '@domix/core/format';
import { sonar, useDomixFeedback } from '@domix/ui';
import { ArrowRight, ChevronRight, Plus } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Escena } from '../lib/Escena';
import s from '../lib/app.module.css';
import { Avisos } from '../lib/Avisos';
import { Encargo } from '../lib/Encargo';
import { aTuFavor, NOMBRE_SERVICIO, rechazadas, usePorcentajes, useTrabajos } from '../lib/jobs';
import { Marco } from '../lib/Marco';
import { useMisSalidas } from '../lib/placa';
import c from './PlacaEnvios.module.css';

type Vista = 'ciudad' | 'cali';

/** Envíos del conductor de placa blanca. Los viajes con pasajeros viven aparte, en «Mi viaje». */
export function PlacaEnvios() {
  const navigate = useNavigate();
  const { toast } = useDomixFeedback();
  const { ofertas, activo } = useTrabajos(true);
  const { datos, recargar } = useMisSalidas();
  const pct = usePorcentajes();
  const [vista, setVista] = useState<Vista>('ciudad');
  const [libres, setLibres] = useState<EncomiendaLibre[] | null>(null);
  const [tomando, setTomando] = useState<number | null>(null);

  const cargar = useCallback(
    () =>
      void caliEncomiendasLibres().then(({ data }) => setLibres(Array.isArray(data) ? data : [])),
    [],
  );
  useEffect(() => {
    const t0 = window.setTimeout(cargar, 0);
    const t = window.setInterval(cargar, 12000);
    const callar = escucharVivo(['conductores:cali'], cargar);
    return () => {
      window.clearTimeout(t0);
      window.clearInterval(t);
      callar();
    };
  }, [cargar]);

  const ciudad = (ofertas ?? []).filter((o) => !rechazadas().includes(o.id));
  const mios = datos?.encomiendas ?? [];
  const tomar = async (id: number) => {
    setTomando(id);
    const { data, error } = await caliTomarEncomienda(id);
    setTomando(null);
    cargar();
    if (error || !data?.ok)
      return void toast(data?.error ?? 'No pudimos asignarte el paquete.', 'warn');
    sonar('listo');
    await recargar();
    toast('Es tuyo. Mira dónde recogerlo.', 'success');
    navigate('/cali/encomienda');
  };

  return (
    <Marco
      accion={
        activo
          ? { texto: 'Ir al servicio', onClick: () => navigate('/home/entrega'), I: ArrowRight }
          : { texto: 'Registrar paquete', onClick: () => navigate('/cali/encomienda'), I: Plus }
      }
    >
      <div role="main" className={s.hoja}>
        <div className={c.cabeza}>
          <h1 className={s.titulo}>Envíos</h1>
          <div className={c.vistas} role="tablist" aria-label="Dónde">
            {(
              [
                ['ciudad', 'En la ciudad', ciudad.length],
                ['cali', 'Entre ciudades', (libres?.length ?? 0) + mios.length],
              ] as const
            ).map(([id, n, k]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={vista === id}
                onClick={() => setVista(id)}
              >
                {n}
                {k ? <i>{k}</i> : null}
              </button>
            ))}
          </div>
        </div>
        <Avisos />
        {activo ? (
          <Link to="/home/entrega" className={c.tarjeta}>
            <div className={s.fila}>
              <b>Servicio en curso</b>
              <ChevronRight size={20} aria-hidden="true" />
            </div>
            <p>{activo.status === 'assigned' ? activo.pickup_address : activo.dropoff_address}</p>
          </Link>
        ) : null}
        {vista === 'ciudad' ? (
          ciudad.length ? (
            <div className={c.lista}>
              {ciudad.map((o) => (
                <Link key={o.id} to={`/home/oferta?id=${o.id}`} className={c.tarjeta}>
                  <div className={s.fila}>
                    <strong>{copFormatter(aTuFavor(o, pct))}</strong>
                    <span className={s.dato} data-gris={o.turbo ? undefined : true}>
                      {NOMBRE_SERVICIO[o.service_type] ?? o.service_type}
                    </span>
                  </div>
                  <Encargo j={o} corto />
                  <p>
                    {o.pickup_address} <ArrowRight size={14} aria-label="hasta" />{' '}
                    {o.dropoff_address}
                  </p>
                </Link>
              ))}
            </div>
          ) : (
            <p className={c.vacio}>
              {ofertas === null ? 'Buscando…' : 'No hay mandados ni domicilios por ahora.'}
            </p>
          )
        ) : (
          <div className={c.lista}>
            {mios.map((e) => (
              <Link key={`m${e.id}`} to="/cali/encomienda" className={c.tarjeta} data-mio>
                <div className={s.fila}>
                  <strong>{copFormatter(Number(e.pago_conductor ?? 0))}</strong>
                  <span className={s.dato}>Lo llevas tú</span>
                </div>
                <b>{e.articulo}</b>
                <p>
                  {e.recogida} <ArrowRight size={14} aria-label="hasta" /> {e.entrega}
                </p>
              </Link>
            ))}
            {(libres ?? []).map((e) => (
              <article key={e.id} className={c.tarjeta}>
                <div className={s.fila}>
                  <strong>{copFormatter(Number(e.pago_conductor ?? 0))}</strong>
                  <span className={s.dato} data-gris>
                    {e.tipo_ruta === 'enviar_a_cali' ? 'A Cali' : 'A Buenaventura'}
                  </span>
                </div>
                <b>{e.articulo}</b>
                <p>
                  {e.recogida} <ArrowRight size={14} aria-label="hasta" /> {e.entrega}
                </p>
                <small>
                  {[e.largo_cm, e.alto_cm, e.ancho_cm].map(Number).join(' × ')} cm,{' '}
                  {Number(e.peso_kg)} kg
                </small>
                <button
                  type="button"
                  className={s.boton}
                  disabled={tomando !== null}
                  onClick={() => void tomar(e.id)}
                >
                  {tomando === e.id ? 'Un momento…' : 'Llevarlo yo'}
                </button>
              </article>
            ))}
            {libres && !libres.length && !mios.length ? (
              <p className={c.vacio}>No hay paquetes esperando carro.</p>
            ) : null}
          </div>
        )}
        <Escena key={vista} de={vista === 'ciudad' ? 'ciudad' : 'carga'} />
      </div>
    </Marco>
  );
}
