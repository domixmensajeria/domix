import { BUENAVENTURA, calcularRuta, COBERTURA_BOUNDS, TILE_URL } from '@domix/api';
import { copFormatter } from '@domix/core/format';
import { MapaDomix, sonar, useDomixFeedback, useRutaViva } from '@domix/ui';
import { MessageCircle, Navigation, Phone, Volume2 } from 'lucide-react';
import { useLlamar } from '@domix/ui/llamada';
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import s from '../lib/app.module.css';
import { useCourierSession } from '../lib/CourierSessionProvider';
import {
  haversineKm,
  km1,
  marcarRecogido,
  paradasDe,
  usePantallaDespierta,
  usePosicion,
  useTrabajos,
} from '../lib/jobs';
import { Encargo } from '../lib/Encargo';
import { OtrasPersonas } from '../lib/OtrasPersonas';
import { Marco, Portada, Volver } from '../lib/Marco';
import c from './RepEntrega.module.css';

export function RepEntrega() {
  const { toast } = useDomixFeedback();
  const llamar = useLlamar();
  const navigate = useNavigate();
  const { session } = useCourierSession();
  const pos = usePosicion(true);
  const { activo, ofertas, refrescar } = useTrabajos(false);
  const [trabajando, setTrabajando] = useState(false);

  const recogiendo = activo?.status === 'assigned';
  const lat = recogiendo ? activo?.pickup_lat : activo?.dropoff_lat;
  const lon = recogiendo ? activo?.pickup_lon : activo?.dropoff_lon;
  const destino = useMemo(() => (lat != null && lon != null ? { lat, lon } : null), [lat, lon]);

  // La ruta se gasta mientras avanzas y se vuelve a pedir solo si tomas otro camino.
  const tramo = useRutaViva(
    pos,
    destino,
    destino ? `${activo?.status}:${destino.lat},${destino.lon}` : '',
    calcularRuta,
  );
  usePantallaDespierta(Boolean(activo));

  const paradas = useMemo(() => paradasDe(activo), [activo]);

  if (!activo) {
    return (
      <Marco>
        <div role="main" className={s.hoja}>
          <Portada
            foto="equipo"
            foco="50% 48%"
            alto
            titulo={ofertas === null ? 'Cargando…' : 'Sin servicio en curso'}
            texto="Cuando aceptes un pedido, aquí verás la ruta, el contacto del cliente y la entrega con PIN."
          >
            <Link to="/home" className={`${s.boton} ${c.corto}`}>
              Ver pedidos abiertos
            </Link>
          </Portada>
        </div>
      </Marco>
    );
  }

  const direccion = recogiendo ? activo.pickup_address : activo.dropoff_address;
  const kmRestantes = tramo.km ?? (pos && destino ? haversineKm(pos, destino) : null);
  const cliente = activo.contact_name ?? 'Cliente';

  const leer = () => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const voz = new SpeechSynthesisUtterance(
      `${recogiendo ? 'Recoge en' : 'Entrega en'} ${direccion}.`,
    );
    voz.lang = 'es-CO';
    window.speechSynthesis.speak(voz);
  };

  const escribir = () => navigate(`/chat/P:${activo.tracking_code}`);

  const recogido = async () => {
    if (!session?.profileId || trabajando) return;
    setTrabajando(true);
    const ok = await marcarRecogido(activo.id, session.profileId);
    setTrabajando(false);
    if (!ok) {
      toast('No pudimos marcar la recogida. Revisa tu conexión.', 'warn');
      return;
    }
    sonar('camino');
    toast('Pedido recogido. Ahora ve al punto de entrega.', 'success');
    refrescar();
  };

  const abrirExterno = destino
    ? `https://www.google.com/maps/dir/?api=1&destination=${destino.lat},${destino.lon}`
    : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${direccion}, Buenaventura`)}`;

  return (
    <Marco menu={false}>
      <div role="main" className={s.conmapa}>
        <div className={s.mapa}>
          <MapaDomix
            tileUrl={TILE_URL}
            center={destino ?? pos ?? BUENAVENTURA}
            zoom={15}
            bounds={COBERTURA_BOUNDS}
            {...(recogiendo ? { origen: destino } : { destino })}
            vivo={pos}
            paradas={recogiendo ? null : paradas}
            ruta={tramo.linea}
            seguir
            etiqueta={tramo.minutos ? `${tramo.minutos} min` : null}
            vivoTipo={/carro|camioneta|placa/i.test(activo.service_type) ? 'carro' : 'moto'}
            paddingInferior={30}
            ariaLabel="Ruta del servicio"
          />
          <div className={s.sobre}>
            <Volver a="/home" />
            <div className={c.voz}>
              <b>
                {kmRestantes == null
                  ? 'Esperando tu ubicación'
                  : tramo.minutos
                    ? `${tramo.minutos} min, ${km1(kmRestantes)} km`
                    : `A ${km1(kmRestantes)} km`}
              </b>
              <button type="button" onClick={leer} aria-label="Leer la dirección en voz alta">
                <Volume2 size={20} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
        <div className={s.panel} data-accion>
          <ol className={c.pasos} aria-label="Avance del servicio">
            {['Recoger', 'Entregar', 'PIN'].map((n, i) => (
              <li
                key={n}
                data-on={i <= (recogiendo ? 0 : 1)}
                aria-current={i === (recogiendo ? 0 : 1) ? 'step' : undefined}
              >
                {n}
              </li>
            ))}
          </ol>
          <div>
            <p className={s.suave}>
              {recogiendo ? 'Recoges en' : 'Entregas en'} · {activo.tracking_code}
            </p>
            <h1 className={c.direccion}>{direccion}</h1>
          </div>
          <Encargo j={activo} />
          {!recogiendo && paradasDe(activo).length ? (
            <div className={s.lista}>
              {paradasDe(activo).map((p, i) => (
                <a
                  key={p.label}
                  className={s.item}
                  href={`https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lon}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <i>{i + 1}</i>
                  <div>
                    <b>{p.label}</b>
                    <small>Parada antes de entregar</small>
                  </div>
                </a>
              ))}
            </div>
          ) : null}
          <a href={abrirExterno} target="_blank" rel="noreferrer" className={s.boton2}>
            <Navigation size={19} aria-hidden="true" /> Abrir en Google Maps
          </a>
          <div className={s.lista}>
            <div className={s.item}>
              <div>
                <b>{cliente}</b>
                <small>Quien pidió</small>
              </div>
              <button
                type="button"
                onClick={escribir}
                aria-label={`Escribir a ${cliente}`}
                className={s.redondo}
              >
                <MessageCircle size={21} aria-hidden="true" />
              </button>
              {llamar ? (
                <button
                  type="button"
                  onClick={() => llamar(`P:${activo.tracking_code}`, cliente)}
                  aria-label={`Llamar a ${cliente}`}
                  className={s.redondo}
                >
                  <Phone size={21} aria-hidden="true" />
                </button>
              ) : null}
            </div>
            <OtrasPersonas hilo={`P:${activo.tracking_code}`} />
            <div className={s.item}>
              <div>
                <b>{activo.payment_method === 'cash' ? 'Cobra en efectivo' : 'Ya está pagado'}</b>
                <small>{activo.payment_method === 'cash' ? 'Al entregar' : 'No cobres nada'}</small>
              </div>
              {activo.payment_method === 'cash' ? (
                <strong>{copFormatter(activo.price)}</strong>
              ) : null}
            </div>
          </div>
          <div className={s.pieaccion}>
            {recogiendo ? (
              <button
                type="button"
                onClick={() => void recogido()}
                disabled={trabajando}
                className={s.boton}
              >
                {trabajando ? 'Guardando…' : 'Ya recogí el pedido'}
              </button>
            ) : (
              <button type="button" onClick={() => navigate('/home/pin')} className={s.boton}>
                Llegué, pedir el PIN
              </button>
            )}
          </div>
        </div>
      </div>
    </Marco>
  );
}
