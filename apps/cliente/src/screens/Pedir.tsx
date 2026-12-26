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
import { MapaDomix, sonar, useDomixFeedback, type MapaPunto } from '@domix/ui';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router';
import {
  ArrowLeft,
  ArrowUpDown,
  Clock,
  House,
  Landmark,
  LocateFixed,
  MapPin,
  MapPinned,
  Plus,
  Route,
  Search,
  X,
  Zap,
} from 'lucide-react';
import { ico_envios, ico_mandados, ico_mensajeria, ico_domicilios } from '@domix/assets';
import { BarraFlotante } from '../lib/BarraFlotante';
import { cotizarDraft, paradasListas, PRECIO_PARADA, usePedidoDraft } from '../lib/pedidoDraft';
import { Ajustes } from '../lib/Ajustes';
import { Usd } from '../lib/dolares';
import styles from './Pedir.module.css';

/** Recogida, entrega o el número de la parada. */
type Extremo = 'pickup' | 'dropoff' | 0 | 1;

const SERVICIOS: Array<{ id: ServiceType; nombre: string; img: string }> = [
  { id: 'domicilio', nombre: 'Domicilio', img: ico_domicilios },
  { id: 'mensajeria', nombre: 'Mensajería', img: ico_mensajeria },
  { id: 'mandado', nombre: 'Mandado', img: ico_mandados },
  { id: 'encomienda', nombre: 'Paquete', img: ico_envios },
];

const RECIENTES = 'domix_direcciones_recientes';
const leerRecientes = (): PuntoMapa[] => {
  try {
    return JSON.parse(localStorage.getItem(RECIENTES) ?? '[]') as PuntoMapa[];
  } catch {
    return [];
  }
};
const nombreCiudad = (c: CiudadDomix) => (c === 'cali' ? 'Cali' : 'Buenaventura');
const ICONO = { barrio: House, lugar: Landmark, direccion: MapPin, via: Route } as const;

export function Pedir() {
  const { toast } = useDomixFeedback();
  const navigate = useNavigate();
  const [draft, update] = usePedidoDraft();
  const { pickup, dropoff, pickupText, dropoffText, paradas, paradasTexto, waitMinutes, turbo } =
    draft;
  const [ciudad, setCiudad] = useState<CiudadDomix>(() =>
    pickup
      ? ciudadDe(pickup)
      : localStorage.getItem('domix_city') === 'Cali'
        ? 'cali'
        : 'buenaventura',
  );
  const [paso, setPaso] = useState<1 | 2>(1);
  const [campo, setCampo] = useState<Extremo>(pickup ? 'dropoff' : 'pickup');
  const [hallazgos, setHallazgos] = useState<{ clave: string; items: PuntoMapa[] } | null>(null);
  const [marcando, setMarcando] = useState<Extremo | null>(null);
  const [linea, setLinea] = useState<{
    clave: string;
    puntos: Array<[number, number]> | null;
  } | null>(null);
  const [recientes, setRecientes] = useState<PuntoMapa[]>(leerRecientes);
  const [editando, setEditando] = useState(() =>
    /[?&](buscar|from|to)=/.test(window.location.search),
  );
  const cajas = useRef<Partial<Record<Extremo, HTMLInputElement | null>>>({});
  const cerrar = () => {
    setEditando(false);
    (document.activeElement as HTMLElement | null)?.blur();
    window.scrollTo({ top: 0 });
  };

  const textoDe = (e: Extremo) =>
    e === 'pickup' ? pickupText : e === 'dropoff' ? dropoffText : (paradasTexto[e] ?? '');
  const puntoDe = (e: Extremo) =>
    e === 'pickup' ? pickup : e === 'dropoff' ? dropoff : (paradas[e] ?? null);
  const cambiar = (e: Extremo, texto: string, punto: PuntoMapa | null) => {
    if (e === 'pickup') update({ pickupText: texto, pickup: punto });
    else if (e === 'dropoff') update({ dropoffText: texto, dropoff: punto });
    else
      update({
        paradasTexto: paradasTexto.map((t, i) => (i === e ? texto : t)),
        paradas: paradas.map((p, i) => (i === e ? punto : p)),
      });
  };

  const texto = textoDe(campo).trim();
  const buscando = !puntoDe(campo) && texto.length >= 1;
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
    }, 160);
    return () => {
      window.clearTimeout(t);
      control.abort();
    };
  }, [buscando, texto, ciudad, claveBusqueda]);
  // Mientras llega la respuesta nueva se dejan las anteriores: la lista no parpadea.
  const resultados = buscando ? (hallazgos?.items ?? null) : null;
  const alDia = hallazgos?.clave === claveBusqueda;

  const poner = async (extremo: Extremo, p: MapaPunto & Partial<PuntoMapa>, etiqueta?: string) => {
    const [[sur, oeste], [norte, este]] = COBERTURA_BOUNDS;
    if (p.lat < sur || p.lat > norte || p.lon < oeste || p.lon > este) {
      toast('Ese punto está fuera de Buenaventura y Cali.', 'warn');
      return;
    }
    const label =
      etiqueta ?? (await direccionDesdePunto(p.lat, p.lon))?.label ?? 'Punto en el mapa';
    const punto: PuntoMapa = { label, lat: p.lat, lon: p.lon };
    sonar('toque');
    cambiar(extremo, label, punto);
    setCiudad(ciudadDe(punto));
    const lista = [punto, ...leerRecientes().filter((r) => r.label !== label)].slice(0, 5);
    try {
      localStorage.setItem(RECIENTES, JSON.stringify(lista));
    } catch {
      /* sin almacenamiento */
    }
    setRecientes(lista);
    if (p.aproximada) toast('Revisa el punto en el mapa: puedes tocar para moverlo.', 'info');
    // Si falta otra dirección se sigue escribiendo; con todas, se muestra el mapa.
    const orden: Extremo[] = ['pickup', ...(paradas.map((_, i) => i) as Extremo[]), 'dropoff'];
    const falta = orden.find((e) => e !== extremo && !puntoDe(e));
    if (falta !== undefined && !p.aproximada) {
      setCampo(falta);
      cajas.current[falta]?.focus();
    } else {
      cerrar();
      if (p.aproximada) setMarcando(extremo);
    }
  };

  const miUbicacion = () => {
    if (!navigator.geolocation) return toast('Tu navegador no permite ubicarte.', 'info');
    navigator.geolocation.getCurrentPosition(
      (pos) => void poner(campo, { lat: pos.coords.latitude, lon: pos.coords.longitude }),
      () => toast('Activa el permiso de ubicación o marca el punto en el mapa.', 'info'),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  // Lo que venga de Inicio (?from= / ?to= / ?tipo=) entra listo para buscar.
  const precarga = useRef(false);
  useEffect(() => {
    if (precarga.current) return;
    precarga.current = true;
    const qs = new URLSearchParams(window.location.search);
    const tipo = SERVICIOS.find((s) => s.id === qs.get('tipo'))?.id;
    const from = qs.get('from');
    const to = qs.get('to');
    update({
      ...(tipo ? { svc: tipo as typeof draft.svc } : {}),
      ...(from ? { pickupText: from, pickup: null } : {}),
      ...(to ? { dropoffText: to, dropoff: null } : {}),
    });
    // Solo al entrar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [update]);

  // La ruta real es la fuente de los km, el tiempo y la tarifa.
  const camino = useMemo(() => paradasListas(draft), [draft]);
  const claveParadas = camino.map((p) => `${p.lat},${p.lon}`).join('|');
  const cruzaCiudad = Boolean(pickup && dropoff && ciudadDe(pickup) !== ciudadDe(dropoff));
  const clave =
    pickup && dropoff && !cruzaCiudad
      ? `${pickup.lat},${pickup.lon}|${claveParadas}|${dropoff.lat},${dropoff.lon}`
      : null;
  const calculando = clave !== null && linea?.clave !== clave;
  useEffect(() => {
    if (!pickup || !dropoff || !clave) {
      if (draft.ruta) update({ ruta: null });
      return;
    }
    let vigente = true;
    void calcularRuta(pickup, dropoff, camino).then((r) => {
      if (!vigente) return;
      setLinea({ clave, puntos: r?.linea ?? null });
      update({ ruta: r ? { km: r.km, minutos: r.minutos, aproximada: r.aproximada } : null });
      if (!r) toast('No pudimos calcular la ruta. Intenta de nuevo.', 'warn');
    });
    return () => {
      vigente = false;
    };
    // Recalcula solo cuando cambian los puntos.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave]);

  const actual = SERVICIOS.find((s) => s.id === draft.svc) ?? SERVICIOS[0]!;
  const precio = (svc: ServiceType) => cotizarDraft({ ...draft, svc: svc as typeof draft.svc });
  const listo = Boolean(draft.ruta) && !calculando && !cruzaCiudad;
  const cot = precio(actual.id);
  const completas = Boolean(pickup && dropoff) && paradas.every(Boolean) && !cruzaCiudad;

  const fila = (p: PuntoMapa, icono: ReactNode) => {
    const [titulo, ...resto] = p.label.split(',');
    return (
      <button
        key={`${p.label}${p.lat}`}
        type="button"
        className={styles.fila}
        onClick={() => void poner(campo, p, p.label)}
      >
        <i>{icono}</i>
        <span>
          <b>{titulo}</b>
          <small>{resto.join(',').trim() || nombreCiudad(ciudadDe(p))}</small>
        </span>
      </button>
    );
  };

  const entrada = (extremo: Extremo, etiqueta: string) => (
    <label
      key={extremo}
      className={styles.campo}
      data-activo={(editando && campo === extremo) || undefined}
    >
      <i data-tipo={typeof extremo === 'number' ? 'parada' : extremo} aria-hidden="true" />
      <input
        ref={(n) => {
          cajas.current[extremo] = n;
        }}
        value={textoDe(extremo)}
        placeholder={etiqueta}
        aria-label={etiqueta}
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="search"
        onFocus={(e) => {
          setCampo(extremo);
          setEditando(true);
          e.target.select();
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && resultados?.[0]) {
            e.preventDefault();
            void poner(extremo, resultados[0], resultados[0].label);
          }
        }}
        onChange={(e) => cambiar(extremo, e.target.value, null)}
      />
      {typeof extremo === 'number' ? (
        <button
          type="button"
          aria-label="Quitar parada"
          onClick={() =>
            update({
              paradas: paradas.filter((_, i) => i !== extremo),
              paradasTexto: paradasTexto.filter((_, i) => i !== extremo),
            })
          }
        >
          <X size={16} />
        </button>
      ) : textoDe(extremo) && editando && campo === extremo ? (
        <button
          type="button"
          aria-label="Borrar"
          onPointerDown={(e) => {
            e.preventDefault();
            cambiar(extremo, '', null);
          }}
        >
          <X size={16} />
        </button>
      ) : null}
    </label>
  );

  const seguir = () => {
    if (paso === 2) return void navigate('/pedir/paquete');
    if (!completas) {
      const falta = !pickup ? 'pickup' : !dropoff ? 'dropoff' : (paradas.indexOf(null) as 0 | 1);
      setCampo(falta);
      setEditando(true);
      cajas.current[falta]?.focus();
      return;
    }
    cerrar();
    setPaso(2);
  };
  const accion =
    paso === 1
      ? {
          texto: completas ? 'Ver precios' : 'Buscar dirección',
          onClick: seguir,
          Icono: completas ? undefined : Search,
        }
      : { texto: listo ? 'Continuar' : 'Calculando…', onClick: seguir, disabled: !listo };

  return (
    <div className={styles.pantalla} data-paso={paso} data-editando={editando || undefined}>
      <div className={styles.mapa}>
        <MapaDomix
          tileUrl={TILE_URL}
          center={ciudad === 'cali' ? CALI : BUENAVENTURA}
          zoom={14}
          bounds={COBERTURA_BOUNDS}
          origen={pickup}
          destino={dropoff}
          paradas={camino}
          ruta={clave !== null && linea?.clave === clave ? linea.puntos : null}
          onTocar={
            marcando !== null
              ? (p) => {
                  const extremo = marcando;
                  setMarcando(null);
                  void poner(extremo, p);
                }
              : undefined
          }
        />
        {marcando !== null ? (
          <p className={styles.marcar} role="status">
            Toca el mapa en el punto exacto
            <button type="button" onClick={() => setMarcando(null)}>
              Así está bien
            </button>
          </p>
        ) : null}
      </div>
      {paso === 1 ? (
        editando ? (
          <button
            type="button"
            aria-label="Volver al mapa"
            className={styles.volver}
            onClick={cerrar}
          >
            <ArrowLeft size={19} />
          </button>
        ) : (
          <RouterLink to="/" aria-label="Volver" className={styles.volver}>
            <ArrowLeft size={19} />
          </RouterLink>
        )
      ) : (
        <button
          type="button"
          aria-label="Volver a las direcciones"
          className={styles.volver}
          onClick={() => setPaso(1)}
        >
          <ArrowLeft size={19} />
        </button>
      )}

      <Ajustes movil esquina />
      <section className={styles.hoja}>
        {paso === 1 ? (
          <>
            <div className={styles.cabeza}>
              <h1>{draft.svc === 'mandado' ? '¿Dónde es la vuelta?' : '¿A dónde lo llevamos?'}</h1>
              <button
                type="button"
                className={styles.ciudad}
                aria-label={`Buscar en ${ciudad === 'cali' ? 'Buenaventura' : 'Cali'}`}
                onClick={() => {
                  const c = ciudad === 'cali' ? 'buenaventura' : 'cali';
                  setCiudad(c);
                  localStorage.setItem('domix_city', nombreCiudad(c));
                }}
              >
                <MapPin size={13} aria-hidden="true" /> {nombreCiudad(ciudad)}
              </button>
            </div>
            <div className={styles.vidrio}>
              <div className={styles.campos}>
                {entrada('pickup', draft.svc === 'mandado' ? 'Vamos a' : 'Recogemos en')}
                {paradas.map((_, i) => entrada(i as 0 | 1, 'Parada en el camino'))}
                {entrada(
                  'dropoff',
                  draft.svc === 'mandado' ? 'Y te lo llevamos a' : 'Entregamos en',
                )}
              </div>
              <div className={styles.lateral}>
                <button
                  type="button"
                  aria-label="Invertir direcciones"
                  onClick={() => {
                    sonar('toque');
                    update({
                      pickup: dropoff,
                      dropoff: pickup,
                      pickupText: dropoffText,
                      dropoffText: pickupText,
                      paradas: [...paradas].reverse(),
                      paradasTexto: [...paradasTexto].reverse(),
                    });
                  }}
                >
                  <ArrowUpDown size={16} />
                </button>
                {paradas.length < 2 ? (
                  <button
                    type="button"
                    aria-label="Agregar una parada"
                    onClick={() => {
                      sonar('toque');
                      const i = paradas.length as 0 | 1;
                      update({ paradas: [...paradas, null], paradasTexto: [...paradasTexto, ''] });
                      setCampo(i);
                      setEditando(true);
                      window.setTimeout(() => cajas.current[i]?.focus(), 60);
                    }}
                  >
                    <Plus size={17} />
                  </button>
                ) : null}
              </div>
            </div>

            {cruzaCiudad ? (
              <p className={styles.aviso}>
                Entre Buenaventura y Cali va en nuestro carro diario.{' '}
                <RouterLink to="/cali/encomienda">Enviar paquete</RouterLink>
              </p>
            ) : null}

            <div className={styles.lista}>
              {resultados?.map((p) => {
                const I = ICONO[p.tipo ?? 'direccion'];
                return fila(p, <I size={18} />);
              })}
              {buscando && alDia && resultados?.length === 0 ? (
                <p className={styles.nota}>
                  No aparece. Prueba con el barrio o márcalo en el mapa.
                </p>
              ) : null}
              {editando || !completas ? (
                <>
                  <button type="button" className={styles.fila} onClick={miUbicacion}>
                    <i>
                      <LocateFixed size={18} />
                    </i>
                    <span>
                      <b>Mi ubicación</b>
                    </span>
                  </button>
                  <button
                    type="button"
                    className={styles.fila}
                    onClick={() => {
                      setMarcando(campo);
                      cerrar();
                    }}
                  >
                    <i>
                      <MapPinned size={18} />
                    </i>
                    <span>
                      <b>Marcar en el mapa</b>
                    </span>
                  </button>
                  {buscando
                    ? null
                    : recientes
                        .filter((r) => ciudadDe(r) === ciudad)
                        .slice(0, editando ? 5 : 2)
                        .map((r) => fila(r, <Clock size={18} />))}
                </>
              ) : null}
            </div>
          </>
        ) : (
          <>
            <div className={styles.cabeza}>
              <h1>Elige el servicio</h1>
              <span className={styles.km}>
                {calculando || !draft.ruta
                  ? '…'
                  : `${draft.ruta.km.toFixed(1).replace('.', ',')} km`}
              </span>
            </div>
            <div className={styles.servicios} role="radiogroup" aria-label="Servicio">
              {SERVICIOS.map((s) => {
                const q = precio(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    role="radio"
                    aria-checked={draft.svc === s.id}
                    onClick={() => {
                      sonar('toque');
                      update({ svc: s.id as typeof draft.svc });
                    }}
                  >
                    <img src={s.img} alt="" />
                    <span>
                      <b>{s.nombre}</b>
                      <small>{listo ? `${q.etaMin} min` : 'Calculando…'}</small>
                    </span>
                    <strong>
                      {listo ? copFormatter(q.total) : ''} {listo ? <Usd cop={q.total} /> : null}
                    </strong>
                  </button>
                );
              })}
            </div>
            {draft.svc === 'mandado' ? (
              <div className={styles.extra}>
                <Clock size={18} aria-hidden="true" />
                <span>
                  <b>Tiempo de espera</b>
                  <small>15 min incluidos</small>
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
              className={styles.extra}
              onClick={() => {
                sonar('toque');
                update({ turbo: !turbo });
              }}
            >
              <Zap size={18} aria-hidden="true" />
              <span>
                <b>Turbo</b>
                <small>Sale de primero por $3.500</small>
              </span>
              <i data-on={turbo || undefined} />
            </button>
            {camino.length ? (
              <p className={styles.nota}>
                {camino.length === 1 ? 'Una parada' : 'Dos paradas'}:{' '}
                {copFormatter(camino.length * PRECIO_PARADA)}
              </p>
            ) : null}
          </>
        )}
        <button
          type="button"
          className={styles.principal}
          disabled={paso === 1 ? !completas : !listo}
          onClick={seguir}
        >
          {paso === 1
            ? 'Ver precios'
            : listo
              ? `Continuar, ${copFormatter(cot.total)}`
              : 'Calculando…'}
        </button>
      </section>
      {editando ? null : paso === 1 ? (
        <BarraFlotante lado accion={accion} />
      ) : (
        <BarraFlotante
          lado
          accion={accion}
          resumen={{
            titulo: listo ? copFormatter(cot.total) : '…',
            texto: listo ? `${actual.nombre}, ${cot.etaMin} min` : actual.nombre,
          }}
        />
      )}
    </div>
  );
}
