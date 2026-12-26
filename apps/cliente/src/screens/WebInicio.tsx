import {
  domix_logo_blanco,
  ico_distribucion,
  ico_domicilios,
  ico_mandados,
  ico_viajes,
} from '@domix/assets';
import { buscarDirecciones } from '@domix/api';
import { appUrl } from '@domix/core/links';
import { BannerCarousel, BuscadorDireccion } from '@domix/ui';
import { IconoVivo } from '@domix/ui/icono-vivo';
import { BannerTrabaja, FotoHd, PieDomix } from '@domix/ui/sitio';
import { ArrowDownUp } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Ajustes } from '../lib/Ajustes';
import { usePrecioCali } from '../lib/cali';
import { useNovedades } from '../lib/novedades';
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
    vivo: 'mandados',
    ruta: '/pedir?tipo=mandado',
    precio: '$5.000',
  },
  { id: 'cali', nombre: 'Viajes a Cali', img: ico_viajes, ruta: '/cali', precio: '' },
  {
    id: 'masiva',
    nombre: 'Distribución',
    img: ico_distribucion,
    vivo: 'distribucion',
    ruta: '/masiva',
    precio: '$4.000',
  },
] as const;

const ACCION = {
  domicilio: 'Pedir domicilio',
  mandado: 'Pedir mandado',
  cali: 'Ver salidas',
  masiva: 'Programar entregas',
} as const;

const PIE = [
  {
    titulo: 'Servicios',
    enlaces: [
      ['Domicilios', '/pedir?tipo=domicilio'],
      ['Mandados', '/pedir?tipo=mandado'],
      ['Viajes a Cali', '/cali'],
      ['Paquetes a Cali', '/cali/encomienda'],
    ],
  },
  {
    titulo: 'Negocios',
    enlaces: [
      ['Domix para negocios', appUrl('negocios', '/')],
      ['Entrega masiva', '/masiva'],
      ['Bodega y logística', '/logistica'],
    ],
  },
  {
    titulo: 'Tu cuenta',
    enlaces: [
      ['Actividad', '/pedidos'],
      ['Recargar saldo', '/recargar'],
      ['Soporte', '/soporte'],
      ['Trabaja con Domix', appUrl('negocios', '/repartidores')],
    ],
  },
  {
    titulo: 'Legal',
    enlaces: [
      ['Términos', '/terminos'],
      ['Privacidad', '/privacidad'],
      ['Devoluciones', '/legal/reembolsos'],
      ['Mis datos', '/legal/mis-datos'],
    ],
  },
] as const;

const MAS = [
  {
    a: '/cali/encomienda',
    titulo: 'Paquetes a Cali',
    texto: 'Desde $26.000, sale todos los días',
    foto: '/intro/van',
    foco: '50% 56%',
  },
  {
    a: '/logistica',
    titulo: 'Bodega y logística',
    texto: 'Desde $1.000 por unidad al mes',
    foto: '/intro/bodega',
    foco: '50% 16%',
  },
  {
    a: '/pedidos',
    titulo: 'Sigue tu pedido',
    texto: 'Mapa en vivo y PIN de entrega',
    foto: '/intro/reparto',
    foco: '50% 24%',
  },
];

/** Inicio PRO en desktop, laptop y tablet: novedades en movimiento a la izquierda; cotizador y servicios a la derecha. */
export function WebInicio() {
  const navigate = useNavigate();
  const novedades = useNovedades(true);
  const cali = usePrecioCali();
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
        <div className={styles.vitrina}>
          <BannerCarousel ariaLabel="Novedades" slides={novedades} />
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
                  <span className={styles.icono}>
                    {'vivo' in s ? (
                      <IconoVivo cual={s.vivo} img={s.img} />
                    ) : (
                      <img src={s.img} alt="" />
                    )}
                  </span>
                  <b>{s.nombre}</b>
                  <small>{s.precio || cali}</small>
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
        </div>
      </section>

      <div className={styles.mas}>
        {MAS.map((m) => (
          <Link key={m.a} to={m.a}>
            <FotoHd foto={m.foto} foco={m.foco} ancho="(min-width: 960px) 34vw, 100vw" />
            <b>{m.titulo}</b>
            <span>{m.texto}</span>
          </Link>
        ))}
      </div>

      <section className={styles.trabaja}>
        <BannerTrabaja href={appUrl('negocios', '/repartidores')} carpeta="/intro" />
      </section>
      <BarraFlotante
        accion={{
          texto: ocupado ? 'Un momento…' : ACCION[activo],
          onClick: () => void continuar(),
          disabled: ocupado,
        }}
      />
      <div className={styles.pie}>
        <PieDomix
          logo={domix_logo_blanco}
          desde="domixmensajeria.com"
          columnas={PIE}
          ajustes={<Ajustes />}
        />
      </div>
    </main>
  );
}
