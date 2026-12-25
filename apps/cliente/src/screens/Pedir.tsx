import {
  BUENAVENTURA,
  buscarDirecciones,
  CALI,
  calcularRuta,
  ciudadDe,
  COBERTURA_BOUNDS,
  direccionDesdePunto,
  TILE_URL,
  type CiudadDomix,
  type PuntoMapa,
} from '@domix/api';
import { copFormatter, type ServiceType } from '@domix/core';
import { MapaDomix, useDomixFeedback, type MapaPunto } from '@domix/ui';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router';
import { ArrowLeft, ArrowUpDown, Clock, LocateFixed, MapPin, Star, Zap } from 'lucide-react';
import { ico_envios, ico_mandados, ico_mensajeria, ico_domicilios } from '@domix/assets';
import { BarraFlotante } from '../lib/BarraFlotante';
import { PedidoActivo } from '../lib/pedidoActivo';
import { cotizarDraft, usePedidoDraft } from '../lib/pedidoDraft';
import styles from './Pedir.module.css';

type Extremo = 'pickup' | 'dropoff';

const SERVICIOS: Array<{ id: ServiceType; nombre: string; detalle: string; img: string }> = [
  {
    id: 'domicilio',
    nombre: 'Domicilio',
    detalle: 'Comidas, farmacia y paquetes cortos',
    img: ico_domicilios,
  },
  {
    id: 'mensajeria',
    nombre: 'Mensajería',
    detalle: 'Sobres, firmas y diligencias',
    img: ico_mensajeria,
  },
  { id: 'mandado', nombre: 'Mandado', detalle: 'Compramos o hacemos la fila', img: ico_mandados },
  { id: 'encomienda', nombre: 'Paquete', detalle: 'Cajas medianas', img: ico_envios },
];

const DESTACADOS: Record<CiudadDomix, string[]> = {
  buenaventura: ['Terminal de Transporte', 'Muelle Turístico', 'Hospital', 'Aeropuerto'],
  cali: ['Terminal de Transportes', 'Unicentro', 'Chipichape', 'Universidad del Valle'],
};

const RECIENTES = 'domix_direcciones_recientes';
const leerRecientes = (): PuntoMapa[] => {
  try {
    return JSON.parse(localStorage.getItem(RECIENTES) ?? '[]') as PuntoMapa[];
  } catch {
    return [];
  }
};
const nombreCiudad = (c: CiudadDomix) => (c === 'cali' ? 'Cali' : 'Buenaventura');

/** Pedido en pasos: 1) direcciones, 2) servicio y precio. Sigue en /pedir/paquete y /pedir/pago. */
export function Pedir() {
  const { toast } = useDomixFeedback();
  const navigate = useNavigate();
  const [draft, update] = usePedidoDraft();
  const { pickup, dropoff, pickupText, dropoffText, waitMinutes, turbo } = draft;
  const [ciudad, setCiudad] = useState<CiudadDomix>(() =>
    pickup ? ciudadDe(pickup) : 'buenaventura',
  );
  const [paso, setPaso] = useState<1 | 2>(pickup && dropoff ? 2 : 1);
  const [campo, setCampo] = useState<Extremo>(pickup ? 'dropoff' : 'pickup');
  const [hallazgos, setHallazgos] = useState<{ clave: string; items: PuntoMapa[] } | null>(null);
  const [marcando, setMarcando] = useState<Extremo | null>(null);
  const [linea, setLinea] = useState<{
    clave: string;
    puntos: Array<[number, number]> | null;
  } | null>(null);
  const [recientes, setRecientes] = useState<PuntoMapa[]>(leerRecientes);
  const [editando, setEditando] = useState(() =>
    new URLSearchParams(window.location.search).has('buscar'),
  );
  const cajaRecogida = useRef<HTMLInputElement | null>(null);
  const cajaEntrega = useRef<HTMLInputElement | null>(null);
  const cerrar = () => {
    setEditando(false);
    (document.activeElement as HTMLElement | null)?.blur();
    window.scrollTo({ top: 0 });
  };

  const texto = (campo === 'pickup' ? pickupText : dropoffText).trim();
  const elegido = campo === 'pickup' ? pickup : dropoff;
  const buscando = !elegido && texto.length >= 3;
  const claveBusqueda = `${ciudad}|${texto}`;

  useEffect(() => {
    if (!buscando) return;
    const control = new AbortController();
    const t = window.setTimeout(() => {
      buscarDirecciones(texto, control.signal, ciudad)
        .catch(() => [] as PuntoMapa[])
        .then((items) => {
          if (!control.signal.aborted) setHallazgos({ clave: claveBusqueda, items });
        });
    }, 300);
    return () => {
      window.clearTimeout(t);
      control.abort();
    };
  }, [buscando, texto, ciudad, claveBusqueda]);

  const poner = async (extremo: Extremo, p: MapaPunto, etiqueta?: string) => {
    const [[sur, oeste], [norte, este]] = COBERTURA_BOUNDS;
    if (p.lat < sur || p.lat > norte || p.lon < oeste || p.lon > este) {
      toast('Ese punto está fuera de nuestra cobertura (Buenaventura y Cali).', 'warn');
      return;
    }
    const label =
      etiqueta ?? (await direccionDesdePunto(p.lat, p.lon))?.label ?? 'Punto marcado en el mapa';
    const punto = { label, lat: p.lat, lon: p.lon };
    update(
      extremo === 'pickup'
        ? { pickup: punto, pickupText: label }
        : { dropoff: punto, dropoffText: label },
    );
    setCiudad(ciudadDe(punto));
    const lista = [punto, ...leerRecientes().filter((r) => r.label !== label)].slice(0, 5);
    try {
      localStorage.setItem(RECIENTES, JSON.stringify(lista));
    } catch {
      /* sin almacenamiento */
    }
    setRecientes(lista);
    // Si falta el otro punto, se sigue escribiendo; con los dos, se muestra el mapa.
    const falta = extremo === 'pickup' ? !dropoff : !pickup;
    if (falta) {
      const otro = extremo === 'pickup' ? 'dropoff' : 'pickup';
      setCampo(otro);
      (otro === 'pickup' ? cajaRecogida : cajaEntrega).current?.focus();
    } else cerrar();
  };

  const miUbicacion = () => {
    if (!navigator.geolocation) {
      toast('Tu navegador no permite ubicarte. Márcalo en el mapa.', 'info');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => void poner(campo, { lat: pos.coords.latitude, lon: pos.coords.longitude }),
      () =>
        toast('No pudimos obtener tu ubicación. Revisa el permiso o márcala en el mapa.', 'info'),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  // Lo que venga de Inicio (?from= / ?to=) entra como texto a buscar.
  const precarga = useRef(false);
  useEffect(() => {
    if (precarga.current) return;
    precarga.current = true;
    const qs = new URLSearchParams(window.location.search);
    const from = qs.get('from');
    const to = qs.get('to');
    const tipo = SERVICIOS.find((s) => s.id === qs.get('tipo'))?.id;
    if (tipo) update({ svc: tipo as typeof draft.svc });
    if (from) update({ pickupText: from, pickup: null });
    if (to) update({ dropoffText: to, dropoff: null });
    // Solo al entrar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [update]);

  // La ruta real es la fuente de los km, el tiempo y la tarifa.
  const cruzaCiudad = Boolean(pickup && dropoff && ciudadDe(pickup) !== ciudadDe(dropoff));
  const clave =
    pickup && dropoff && !cruzaCiudad
      ? `${pickup.lat},${pickup.lon}|${dropoff.lat},${dropoff.lon}`
      : null;
  const calculando = clave !== null && linea?.clave !== clave;
  useEffect(() => {
    if (!pickup || !dropoff || !clave) {
      if (draft.ruta) update({ ruta: null });
      return;
    }
    let vigente = true;
    void calcularRuta(pickup, dropoff).then((r) => {
      if (!vigente) return;
      setLinea({ clave, puntos: r?.linea ?? null });
      update({ ruta: r ? { km: r.km, minutos: r.minutos, aproximada: r.aproximada } : null });
      if (!r) toast('No pudimos calcular la ruta. Revisa los puntos o intenta de nuevo.', 'warn');
    });
    return () => {
      vigente = false;
    };
    // Recalcula solo cuando cambian los puntos.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave]);

  const resultados = buscando && hallazgos?.clave === claveBusqueda ? hallazgos.items : null;
  const actual = SERVICIOS.find((s) => s.id === draft.svc) ?? SERVICIOS[0]!;
  const precio = (svc: ServiceType) => cotizarDraft({ ...draft, svc: svc as typeof draft.svc });
  const listo = Boolean(draft.ruta) && !calculando && !cruzaCiudad;

  const fila = (p: PuntoMapa, icono: ReactNode) => {
    const [titulo, ...resto] = p.label.split(',');
    return (
      <button
        key={`${p.label}${p.lat}`}
        type="button"
        className={styles.fila}
        onClick={() => void poner(campo, p, p.label)}
      >
        {icono}
        <span>
          <b>{titulo}</b>
          <small>{resto.join(',').trim() || nombreCiudad(ciudadDe(p))}</small>
        </span>
      </button>
    );
  };

  const entrada = (extremo: Extremo, etiqueta: string, ejemplo: string) => (
    <label className={styles.campo}>
      <span>{etiqueta}</span>
      <input
        ref={extremo === 'pickup' ? cajaRecogida : cajaEntrega}
        value={extremo === 'pickup' ? pickupText : dropoffText}
        placeholder={ejemplo}
        autoComplete="off"
        onFocus={(e) => {
          setCampo(extremo);
          setEditando(true);
          e.target.select();
        }}
        onChange={(e) =>
          update(
            extremo === 'pickup'
              ? { pickupText: e.target.value, pickup: null }
              : { dropoffText: e.target.value, dropoff: null },
          )
        }
      />
    </label>
  );

  return (
    <div className={styles.pantalla} data-paso={paso}>
      <div className={styles.mapa}>
        <MapaDomix
          tileUrl={TILE_URL}
          center={ciudad === 'cali' ? CALI : BUENAVENTURA}
          zoom={14}
          bounds={COBERTURA_BOUNDS}
          origen={pickup}
          destino={dropoff}
          ruta={clave !== null && linea?.clave === clave ? linea.puntos : null}
          onTocar={
            marcando
              ? (p) => {
                  const extremo = marcando;
                  setMarcando(null);
                  void poner(extremo, p);
                }
              : undefined
          }
        />
      </div>
      {paso === 1 ? (
        <RouterLink to="/" aria-label="Volver" className={styles.volver}>
          <ArrowLeft size={20} />
        </RouterLink>
      ) : (
        <button
          type="button"
          aria-label="Volver a las direcciones"
          className={styles.volver}
          onClick={() => setPaso(1)}
        >
          <ArrowLeft size={20} />
        </button>
      )}

      <section className={`${styles.hoja} ${paso === 1 && editando ? styles.expandida : ''}`}>
        <ol className={styles.pasos} aria-label={`Paso ${paso} de 4`}>
          {['Ruta', 'Servicio', 'Detalles', 'Pago'].map((n, k) => (
            <li key={n} data-hecho={k + 1 < paso} data-ahora={k + 1 === paso}>
              {n}
            </li>
          ))}
        </ol>

        {paso === 1 ? (
          <>
            <div className={styles.cabeza}>
              <h1>¿A dónde lo llevamos?</h1>
              {editando ? (
                <button type="button" onClick={cerrar}>
                  Ver mapa
                </button>
              ) : null}
            </div>
            <PedidoActivo />
            <div className={styles.ciudades} role="group" aria-label="Ciudad">
              {(['buenaventura', 'cali'] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-pressed={ciudad === c}
                  onClick={() => setCiudad(c)}
                >
                  {nombreCiudad(c)}
                </button>
              ))}
            </div>
            <div className={styles.direcciones}>
              <div className={styles.linea}>
                <i />
                <s />
                <b />
              </div>
              <div className={styles.campos}>
                {entrada('pickup', 'Recogemos en', 'Barrio, calle o lugar')}
                {entrada('dropoff', 'Entregamos en', '¿A dónde?')}
              </div>
              <button
                type="button"
                aria-label="Invertir direcciones"
                className={styles.invertir}
                onClick={() =>
                  update({
                    pickup: dropoff,
                    dropoff: pickup,
                    pickupText: dropoffText,
                    dropoffText: pickupText,
                  })
                }
              >
                <ArrowUpDown size={17} />
              </button>
            </div>

            {cruzaCiudad ? (
              <p className={styles.aviso}>
                Entre Buenaventura y Cali el envío va en nuestro servicio intermunicipal.{' '}
                <RouterLink to="/cali/encomienda">Enviar encomienda</RouterLink>
              </p>
            ) : null}

            <div className={styles.lista}>
              {buscando ? (
                resultados === null ? (
                  <p className={styles.nota}>Buscando…</p>
                ) : resultados.length === 0 ? (
                  <p className={styles.nota}>
                    No la encontramos. Escribe el barrio o márcala en el mapa.
                  </p>
                ) : (
                  resultados.map((p) => fila(p, <MapPin size={20} />))
                )
              ) : null}
              <button type="button" className={styles.fila} onClick={miUbicacion}>
                <LocateFixed size={20} />
                <span>
                  <b>Usar mi ubicación</b>
                </span>
              </button>
              <button
                type="button"
                className={styles.fila}
                onClick={() => {
                  setMarcando(campo);
                  cerrar();
                  toast('Toca el mapa para marcar el punto.', 'info');
                }}
              >
                <MapPin size={20} />
                <span>
                  <b>{marcando ? 'Toca el mapa…' : 'Marcar en el mapa'}</b>
                </span>
              </button>
              {buscando ? null : (
                <>
                  {recientes
                    .filter((r) => ciudadDe(r) === ciudad)
                    .map((r) => fila(r, <Clock size={20} />))}
                  {DESTACADOS[ciudad].map((nombre) => (
                    <button
                      key={nombre}
                      type="button"
                      className={styles.fila}
                      onClick={() =>
                        update(
                          campo === 'pickup'
                            ? { pickupText: nombre, pickup: null }
                            : { dropoffText: nombre, dropoff: null },
                        )
                      }
                    >
                      <Star size={20} />
                      <span>
                        <b>{nombre}</b>
                        <small>{nombreCiudad(ciudad)}</small>
                      </span>
                    </button>
                  ))}
                </>
              )}
            </div>
            <button
              type="button"
              className={styles.principal}
              disabled={!pickup || !dropoff || cruzaCiudad}
              onClick={() => setPaso(2)}
            >
              {pickup && dropoff ? 'Ver precios' : 'Elige las dos direcciones'}
            </button>
          </>
        ) : (
          <>
            <h1>Elige el servicio</h1>
            <p className={styles.nota}>
              {calculando
                ? 'Calculando ruta…'
                : draft.ruta
                  ? `${draft.ruta.km.toFixed(1).replace('.', ',')} km${draft.ruta.aproximada ? ' (aprox.)' : ''}`
                  : 'Sin ruta'}
            </p>
            <div className={styles.lista}>
              {SERVICIOS.map((s) => {
                const q = precio(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    aria-pressed={draft.svc === s.id}
                    className={styles.servicio}
                    onClick={() => update({ svc: s.id as typeof draft.svc })}
                  >
                    <img src={s.img} alt="" />
                    <span>
                      <b>{s.nombre}</b>
                      <small>{listo ? `${q.etaMin} min · ${s.detalle}` : s.detalle}</small>
                    </span>
                    <strong>{listo ? copFormatter(q.total) : '—'}</strong>
                  </button>
                );
              })}
              {draft.svc === 'mandado' ? (
                <div className={styles.espera}>
                  <span>
                    <b>Espera / compra</b>
                    <small>15 min incluidos, luego $250/min</small>
                  </span>
                  <button
                    type="button"
                    aria-label="Restar 5 minutos"
                    onClick={() => update({ waitMinutes: Math.max(0, waitMinutes - 5) })}
                  >
                    −
                  </button>
                  <em>{waitMinutes} min</em>
                  <button
                    type="button"
                    aria-label="Sumar 5 minutos"
                    onClick={() => update({ waitMinutes: Math.min(90, waitMinutes + 5) })}
                  >
                    +
                  </button>
                </div>
              ) : null}
              <button
                type="button"
                role="switch"
                aria-checked={turbo}
                className={styles.turbo}
                onClick={() => update({ turbo: !turbo })}
              >
                <Zap size={18} />
                <span>
                  <b>Turbo, lo necesito ya</b>
                  <small>$3.500 más</small>
                </span>
                <i data-on={turbo} />
              </button>
            </div>
            <button
              type="button"
              className={styles.principal}
              disabled={!listo}
              onClick={() => navigate('/pedir/paquete')}
            >
              {listo
                ? `Elegir ${actual.nombre} · ${copFormatter(precio(actual.id).total)}`
                : 'Calculando…'}
            </button>
          </>
        )}
      </section>
      {paso === 1 && !editando ? <BarraFlotante /> : null}
    </div>
  );
}
