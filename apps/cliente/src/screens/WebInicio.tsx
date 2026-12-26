import { ico_distribucion, ico_domicilios, ico_mandados, ico_viajes } from '@domix/assets';
import { BUENAVENTURA, buscarDirecciones, COBERTURA_BOUNDS, TILE_URL } from '@domix/api';
import { BuscadorDireccion, MapaDomix } from '@domix/ui';
import { ArrowDownUp, ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { BarraFlotante } from '../lib/BarraFlotante';
import { usePedidoDraft, type PuntoPedido } from '../lib/pedidoDraft';
import styles from './WebInicio.module.css';

const SERVICIOS = [
  {
    id: 'domicilio',
    nombre: 'Domicilios',
    img: ico_domicilios,
    ruta: '/pedir?tipo=domicilio',
    precio: '$6.000',
  },
  {
    id: 'mandado',
    nombre: 'Mandados',
    img: ico_mandados,
    ruta: '/pedir?tipo=mandado',
    precio: '$5.000',
  },
  { id: 'cali', nombre: 'Viajes a Cali', img: ico_viajes, ruta: '/cali', precio: '$60.000' },
  {
    id: 'masiva',
    nombre: 'Distribución',
    img: ico_distribucion,
    ruta: '/masiva',
    precio: '$4.000',
  },
] as const;

const MAS = [
  {
    a: '/cali/encomienda',
    titulo: 'Paquetes a Cali',
    texto: 'Desde $26.000, sale todos los días',
    foto: '/intro/van.webp',
  },
  {
    a: '/logistica',
    titulo: 'Bodega y logística',
    texto: 'Desde $1.000 por unidad al mes',
    foto: '/portadas/bodega-b2b.webp',
  },
  {
    a: '/pedidos',
    titulo: 'Sigue tu pedido',
    texto: 'Mapa en vivo y PIN de entrega',
    foto: '/portadas/domicilios.webp',
  },
];

/** Inicio PRO en desktop, laptop y tablet: mapa grande a la izquierda + cotizador y servicios a la derecha. */
export function WebInicio() {
  const navigate = useNavigate();
  const [activo, setActivo] = useState<(typeof SERVICIOS)[number]['id']>('domicilio');
  const [draft, update] = usePedidoDraft();
  const [ciudad, setCiudad] = useState(() => localStorage.getItem('domix_city') ?? 'Buenaventura');
  const [aviso, setAviso] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const actual = SERVICIOS.find((s) => s.id === activo) ?? SERVICIOS[0];
  const conRuta = activo === 'domicilio' || activo === 'mandado';
  const otra = ciudad === 'Cali' ? 'Buenaventura' : 'Cali';
  const zona = ciudad === 'Cali' ? 'cali' : 'buenaventura';
  const cambiarCiudad = () => {
    localStorage.setItem('domix_city', otra);
    setCiudad(otra);
  };
  const intercambiar = () =>
    update({
      pickup: draft.dropoff,
      dropoff: draft.pickup,
      pickupText: draft.dropoffText,
      dropoffText: draft.pickupText,
    });

  /** Lo que se escribe aquí es definitivo: el siguiente paso ya no vuelve a pedir direcciones ni servicio. */
  const continuar = async () => {
    if (activo === 'cali') return void navigate(`/cali?de=${ciudad}`);
    if (!conRuta) return void navigate(actual.ruta);
    update({ svc: activo, necesita: '', compra: 0, paradas: [], paradasTexto: [] });
    setAviso(null);
    setOcupado(true);
    const resolver = async (punto: PuntoPedido | null, texto: string) =>
      punto ??
      (texto.trim().length > 2
        ? ((
            await buscarDirecciones(texto.trim(), new AbortController().signal, zona).catch(
              () => [],
            )
          )[0] ?? null)
        : null);
    const [a, b] = await Promise.all([
      resolver(draft.pickup, draft.pickupText),
      resolver(draft.dropoff, draft.dropoffText),
    ]);
    setOcupado(false);
    update({
      ...(a ? { pickup: a, pickupText: a.label } : {}),
      ...(b ? { dropoff: b, dropoffText: b.label } : {}),
    });
    if (a && b) return void navigate('/pedir/paquete');
    if (!draft.pickupText.trim() && !draft.dropoffText.trim())
      return void navigate(`/pedir?tipo=${activo}`);
    setAviso(a ? 'Escribe a dónde lo llevamos.' : 'Escribe dónde recogemos.');
  };
  const campo = (cual: 'pickup' | 'dropoff', etiqueta: string, placeholder: string) => (
    <BuscadorDireccion
      etiqueta={etiqueta}
      placeholder={placeholder}
      valor={cual === 'pickup' ? draft.pickupText : draft.dropoffText}
      confirmado={Boolean(draft[cual])}
      buscar={(q, s) => buscarDirecciones(q, s, zona)}
      onEscribir={(v) =>
        update(
          cual === 'pickup' ? { pickupText: v, pickup: null } : { dropoffText: v, dropoff: null },
        )
      }
      onElegir={(p) =>
        update(
          cual === 'pickup'
            ? { pickupText: p.label, pickup: p }
            : { dropoffText: p.label, dropoff: p },
        )
      }
    />
  );

  return (
    <main className={styles.inicio}>
      <section className={styles.hero}>
        <div className={styles.mapaCard} aria-label="Mapa de cobertura Domix en Buenaventura">
          <MapaDomix tileUrl={TILE_URL} center={BUENAVENTURA} zoom={13} bounds={COBERTURA_BOUNDS} />
          <div className={styles.mapaInfo}>
            <div>
              <span>Cobertura</span>
              <b>Buenaventura ⇄ Cali</b>
            </div>
            <div>
              <span>Desde</span>
              <b>{actual.precio}</b>
            </div>
          </div>
        </div>

        <div className={styles.der}>
          <h1>¿Qué llevamos hoy?</h1>

          <div
            className={styles.serviciosWrap}
            role="radiogroup"
            aria-label="Servicios principales"
          >
            {SERVICIOS.map((s) => {
              const sel = s.id === activo;
              return (
                <button
                  key={s.id}
                  type="button"
                  role="radio"
                  aria-checked={sel}
                  className={sel ? `${styles.srv} ${styles.srvActivo}` : styles.srv}
                  onClick={() => {
                    setActivo(s.id);
                    setAviso(null);
                  }}
                >
                  <img src={s.img} alt="" />
                  <b>{s.nombre}</b>
                </button>
              );
            })}
          </div>

          {activo === 'masiva' ? null : (
            <div className={styles.rutasCard}>
              <div className={styles.rutasLineas} aria-hidden="true">
                <i className={styles.puntoOrigen} />
                <span className={styles.lineaPunteada} />
                <i className={styles.puntoDestino} />
              </div>
              <div className={styles.rutasCampos}>
                {conRuta ? (
                  <>
                    {campo(
                      'pickup',
                      activo === 'mandado' ? 'Vamos a' : 'Recogemos en',
                      'Barrio, calle o lugar',
                    )}
                    <div className={styles.divisor} />
                    {campo('dropoff', 'Entregamos en', 'Escribe a dónde vamos')}
                  </>
                ) : (
                  <>
                    <p className={styles.fijo}>
                      <span>Sales de</span>
                      <b>{ciudad}</b>
                    </p>
                    <div className={styles.divisor} />
                    <p className={styles.fijo}>
                      <span>Llegas a</span>
                      <b>{otra}</b>
                    </p>
                  </>
                )}
              </div>
              <button
                type="button"
                className={styles.swap}
                onClick={conRuta ? intercambiar : cambiarCiudad}
                aria-label="Invertir"
              >
                <ArrowDownUp size={16} aria-hidden="true" />
              </button>
            </div>
          )}
          {aviso ? (
            <p role="alert" className={styles.aviso}>
              {aviso}
            </p>
          ) : null}

          <button
            type="button"
            className={styles.cta}
            disabled={ocupado}
            onClick={() => void continuar()}
          >
            <span>
              {actual.nombre} desde {actual.precio}
            </span>
            <ArrowRight size={18} aria-hidden="true" />
          </button>
        </div>
      </section>

      <div className={styles.mas}>
        {MAS.map((m) => (
          <Link key={m.a} to={m.a}>
            <img src={m.foto} alt="" />
            <b>{m.titulo}</b>
            <span>{m.texto}</span>
          </Link>
        ))}
      </div>

      <BarraFlotante lado />
    </main>
  );
}
