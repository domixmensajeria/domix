import { telIntl } from '@domix/core/format';
import { BUENAVENTURA, calcularRuta, chatEnviar, COBERTURA_BOUNDS, TILE_URL } from '@domix/api';
import { copFormatter } from '@domix/core/format';
import { MapaDomix, sonar, useDomixFeedback } from '@domix/ui';
import { MessageCircle, Navigation, Phone, Volume2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import s from '../lib/app.module.css';
import { useCourierSession } from '../lib/CourierSessionProvider';
import { haversineKm, km1, marcarRecogido, paradasDe, usePosicion, useTrabajos } from '../lib/jobs';
import { Encargo } from '../lib/Encargo';
import { Marco, Portada, Volver } from '../lib/Marco';
import c from './RepEntrega.module.css';

export function RepEntrega() {
  const { openModal, toast } = useDomixFeedback();
  const navigate = useNavigate();
  const { session } = useCourierSession();
  const pos = usePosicion(true);
  const { activo, ofertas, refrescar } = useTrabajos(false);
  const [linea, setLinea] = useState<{ clave: string; puntos: Array<[number, number]> } | null>(
    null,
  );
  const [trabajando, setTrabajando] = useState(false);

  const recogiendo = activo?.status === 'assigned';
  const lat = recogiendo ? activo?.pickup_lat : activo?.dropoff_lat;
  const lon = recogiendo ? activo?.pickup_lon : activo?.dropoff_lon;
  const destino = useMemo(() => (lat != null && lon != null ? { lat, lon } : null), [lat, lon]);

  // Ruta real desde donde estás hasta el siguiente punto (se recalcula al cambiar de tramo).
  const clave = pos && destino ? `${activo?.status}:${destino.lat},${destino.lon}` : '';
  useEffect(() => {
    if (!pos || !destino || !clave) return;
    let vivo = true;
    void calcularRuta(pos, destino).then((r) => {
      if (vivo && r) setLinea({ clave, puntos: r.linea });
    });
    return () => {
      vivo = false;
    };
    // La ruta solo depende del tramo: no se recalcula en cada ping de GPS.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave]);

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
  const kmRestantes = pos && destino ? haversineKm(pos, destino) : null;
  const telefono = (activo.contact_phone ?? '').replace(/\D/g, '');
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

  const escribir = () => {
    openModal({
      badge: `Pedido ${activo.tracking_code}`,
      title: `Mensaje para ${cliente}`,
      subtitle: direccion,
      fields: [
        {
          name: 'message',
          label: 'Mensaje',
          type: 'textarea',
          defaultValue: 'Hola, soy tu repartidor de Domix. Estoy por llegar.',
          required: true,
        },
      ],
      confirmLabel: 'Enviar',
      onConfirm: async (v) => {
        const { data, error } = await chatEnviar({
          p_codigo: activo.tracking_code,
          p_texto: v.message ?? '',
        });
        const r = data as { ok?: boolean; error?: string } | null;
        if (error || r?.ok === false) {
          throw new Error(
            r?.error === 'chat_cerrado'
              ? 'El chat de este pedido ya está cerrado.'
              : 'No se pudo enviar el mensaje. Intenta de nuevo.',
          );
        }
        toast('Mensaje enviado al cliente.', 'success');
      },
    });
  };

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
            ruta={linea?.clave === clave ? linea.puntos : null}
            paddingInferior={30}
            ariaLabel="Ruta del servicio"
          />
          <div className={s.sobre}>
            <Volver a="/home" />
            <div className={c.voz}>
              <b>{kmRestantes != null ? `A ${km1(kmRestantes)} km` : 'Esperando tu ubicación'}</b>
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
                <small>{telefono || 'Sin teléfono'}</small>
              </div>
              <button
                type="button"
                onClick={escribir}
                aria-label={`Escribir a ${cliente}`}
                className={s.redondo}
              >
                <MessageCircle size={21} aria-hidden="true" />
              </button>
              {telefono ? (
                <a
                  href={`tel:${telIntl(telefono)}`}
                  aria-label={`Llamar a ${cliente}`}
                  className={s.redondo}
                >
                  <Phone size={21} aria-hidden="true" />
                </a>
              ) : null}
            </div>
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
