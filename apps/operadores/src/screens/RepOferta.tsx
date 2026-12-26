import { BUENAVENTURA, COBERTURA_BOUNDS, TILE_URL } from '@domix/api';
import { copFormatter } from '@domix/core/format';
import { MapaDomix, useDomixFeedback } from '@domix/ui';
import { X } from 'lucide-react';
import { Fragment, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import s from '../lib/app.module.css';
import { useCourierSession } from '../lib/CourierSessionProvider';
import {
  aceptarOferta,
  aTuFavor,
  haversineKm,
  km1,
  NOMBRE_SERVICIO,
  paradasDe,
  rechazadas,
  rechazar,
  useEnLinea,
  usePorcentajes,
  usePosicion,
  usePunto,
  useTrabajos,
} from '../lib/jobs';
import { Encargo } from '../lib/Encargo';
import { Marco, Portada, Volver } from '../lib/Marco';
import c from './RepCabina.module.css';

const SEGUNDOS = 25;
const VUELTA = 207;

export function RepOferta() {
  const navigate = useNavigate();
  const [consulta] = useSearchParams();
  const elegida = consulta.get('id');
  const { toast } = useDomixFeedback();
  const { session } = useCourierSession();
  const [on] = useEnLinea();
  const pos = usePosicion(on);
  const pct = usePorcentajes();
  const { ofertas, activo } = useTrabajos(true);
  const [descartadas, setDescartadas] = useState<string[]>(() => rechazadas());
  const [aceptando, setAceptando] = useState(false);
  const [cuenta, setCuenta] = useState({ id: '', left: SEGUNDOS });

  const libres = (ofertas ?? []).filter((o) => !descartadas.includes(o.id));
  const oferta = libres.find((o) => o.id === elegida) ?? libres[0] ?? null;
  const ofertaId = oferta?.id;
  const venceEn = cuenta.id === ofertaId ? cuenta.left : SEGUNDOS;

  const descartar = (id: string, aviso?: string) => {
    rechazar(id);
    setDescartadas((prev) => [...prev, id]);
    if (aviso) toast(aviso, 'info');
  };

  // La cuenta regresiva se reinicia con cada oferta nueva; al llegar a 0 pasa a la siguiente.
  useEffect(() => {
    if (!ofertaId) return;
    let faltan = SEGUNDOS;
    const id = window.setInterval(() => {
      faltan -= 1;
      setCuenta({ id: ofertaId, left: faltan });
      if (faltan <= 0) {
        rechazar(ofertaId);
        setDescartadas((prev) => [...prev, ofertaId]);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [ofertaId]);

  const aceptar = async () => {
    if (!oferta || !session?.profileId || aceptando) return;
    setAceptando(true);
    const ok = await aceptarOferta(oferta.id, session.profileId);
    setAceptando(false);
    if (!ok) {
      descartar(oferta.id, 'Ese pedido ya lo tomó otro repartidor.');
      return;
    }
    toast('Pedido aceptado. Ve al punto de recogida.', 'success');
    navigate('/home/entrega');
  };

  const a = usePunto(oferta?.pickup_lat, oferta?.pickup_lon);
  const b = usePunto(oferta?.dropoff_lat, oferta?.dropoff_lon);
  const paradas = useMemo(() => paradasDe(oferta), [oferta]);

  if (activo || !oferta) {
    return (
      <Marco>
        <div role="main" className={s.hoja}>
          <Portada
            foto="reparto"
            foco="50% 25%"
            alto
            titulo={
              activo
                ? 'Ya tienes un servicio en curso'
                : ofertas === null
                  ? 'Buscando pedidos…'
                  : 'No hay pedidos abiertos por ahora'
            }
            texto={
              activo
                ? 'Termínalo antes de tomar otro pedido.'
                : on
                  ? 'Te mostramos el siguiente apenas entre.'
                  : 'Estás desconectado. Conéctate en Inicio para recibir pedidos.'
            }
          >
            <Link to={activo ? '/home/entrega' : '/home'} className={`${s.boton} ${c.conectar}`}>
              {activo ? 'Ir al servicio' : 'Volver a Inicio'}
            </Link>
          </Portada>
        </div>
      </Marco>
    );
  }

  const hastaRecogida = pos && a ? haversineKm(pos, a) : null;
  return (
    <Marco menu={false}>
      <div role="main" className={s.conmapa}>
        <div className={s.mapa}>
          <MapaDomix
            tileUrl={TILE_URL}
            center={a ?? BUENAVENTURA}
            zoom={14}
            bounds={COBERTURA_BOUNDS}
            origen={a}
            destino={b}
            paradas={paradas}
            vivo={pos}
            paddingInferior={30}
            ariaLabel="Recorrido del pedido"
          />
          <div className={s.sobre}>
            <Volver a="/home" />
          </div>
        </div>
        <div className={s.panel} data-accion>
          <div className={s.fila}>
            <div>
              <span className={s.dato} data-gris={oferta.turbo ? undefined : true}>
                {oferta.turbo ? 'Turbo · ' : ''}
                {NOMBRE_SERVICIO[oferta.service_type] ?? oferta.service_type}
              </span>
              <h1 className={`${s.cifra} ${c.gana}`}>{copFormatter(aTuFavor(oferta, pct))}</h1>
              <p className={s.suave}>para ti, de {copFormatter(oferta.price)}</p>
            </div>
            <div role="timer" aria-label={`${venceEn} segundos para aceptar`} className={c.reloj}>
              <svg aria-hidden="true" viewBox="0 0 76 76" fill="none" strokeWidth="6">
                <circle cx="38" cy="38" r="33" stroke="var(--dx-sup2)" />
                <circle
                  cx="38"
                  cy="38"
                  r="33"
                  stroke={venceEn <= 7 ? '#f0a26b' : 'var(--dx-boton)'}
                  strokeLinecap="round"
                  strokeDasharray={VUELTA}
                  strokeDashoffset={Math.round(((SEGUNDOS - venceEn) / SEGUNDOS) * VUELTA)}
                  transform="rotate(-90 38 38)"
                />
              </svg>
              <b>{venceEn}</b>
            </div>
          </div>
          <Encargo j={oferta} />
          <div className={`${s.caja} ${s.datos}`}>
            <div>
              <b>{hastaRecogida != null ? `${km1(hastaRecogida)} km` : '—'}</b>
              <span>para recoger</span>
            </div>
            <div>
              <b>{oferta.distance_km != null ? `${km1(Number(oferta.distance_km))} km` : '—'}</b>
              <span>de recorrido</span>
            </div>
            <div>
              <b>{oferta.eta_minutes != null ? `${oferta.eta_minutes} min` : '—'}</b>
              <span>para entregar</span>
            </div>
          </div>
          <div className={s.ruta}>
            <i />
            <div>
              <b>{oferta.pickup_address}</b>
              <small>Recoges aquí</small>
            </div>
            {paradas.map((p) => (
              <Fragment key={p.label}>
                <i />
                <div>
                  <b>{p.label}</b>
                  <small>Parada</small>
                </div>
              </Fragment>
            ))}
            <i />
            <div>
              <b>{oferta.dropoff_address}</b>
              <small>Entregas aquí</small>
            </div>
          </div>
          <p className={s.suave}>
            {oferta.payment_method === 'cash'
              ? `Cobras ${copFormatter(oferta.price)} en efectivo.`
              : 'El cliente ya pagó. No cobres nada.'}
          </p>
          <div className={s.pieaccion}>
            <button
              type="button"
              aria-label="Rechazar"
              onClick={() => descartar(oferta.id, 'Oferta rechazada. Sigues en línea.')}
              className={`${s.redondo} ${c.no}`}
            >
              <X size={24} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => void aceptar()}
              disabled={aceptando}
              className={s.boton}
            >
              {aceptando ? 'Aceptando…' : 'Aceptar pedido'}
            </button>
          </div>
        </div>
      </div>
    </Marco>
  );
}
