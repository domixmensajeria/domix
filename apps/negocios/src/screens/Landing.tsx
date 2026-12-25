import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowUpRight,
  Building2,
  CheckCircle2,
  ShoppingBag,
  Sparkles,
  Store,
  Truck,
} from 'lucide-react';
import {
  DEFAULT_RULES,
  DEFAULT_TARIFA_ENCOMIENDA_CALI,
  PRECIO_PUESTO_REFERENCIA,
  copFormatter,
  cotizarAlmacenamientoB2B,
  liquidacionPuestoCali,
} from '@domix/core';
import {
  ico_viajes,
  ico_mensajeria,
  img_1cfcea97,
  img_2c12fdf6,
  img_57f7058d,
  img_5899e530,
  img_77f2e2c3,
  img_87a3fe6c,
  img_ba504eb2,
  img_d1b9d809,
  img_d1bd57e2,
  img_f56f6ab7,
} from '@domix/assets';
import { appUrl } from '@domix/core/links';
import { trackDomixEvent, trackWhatsAppClick } from '@domix/ui';
import styles from './Landing.module.css';
import { Audiencias } from './Audiencias';
import { Servicios } from './Servicios';
import { Rastreo, Vitrina } from './Vitrina';
import { BotonWhatsApp, Pie } from './Pie';

interface BusinessVariant {
  id: 'ecommerce' | 'local' | 'importador' | 'corporativo';
  tabLabel: string;
  badge: string;
  title: string;
  description: string;
  photo: string;
  photoAlt: string;
  statValue: string;
  statLabel: string;
  bullets: readonly string[];
  appPath: string;
  ctaLabel: string;
  waText: string;
}

const BUSINESS_VARIANTS: readonly [BusinessVariant, ...BusinessVariant[]] = [
  {
    id: 'ecommerce',
    tabLabel: 'Tiendas Virtuales & E-commerce',
    badge: 'Bodega B2B · Sin mínimos diarios',
    title: 'Almacena en Buenaventura o Cali y despacha desde 1 venta',
    description:
      'Ideal para tiendas de Instagram, Shopify o WhatsApp de Cali y otras ciudades que venden hacia Buenaventura o local: guardamos tu inventario y entregamos el mismo día.',
    photo: '/fotos/bodega.webp',
    photoAlt: 'Bodega B2B Domix para almacenamiento y despacho de tiendas',
    statValue: '$1.000/ud',
    statLabel: 'Bodegaje mensual con acta y foto',
    bullets: [
      'Checklist fotográfico de ingreso + TyC por cada unidad',
      'Despacho urbano desde $6.000 (y escalas B2B hasta $4.000)',
      'Recaudo seguro previo por Saldo Domix o pasarela segura',
    ],
    appPath: '/logistica',
    ctaLabel: 'Abrir Logística B2B',
    waText: 'Hola Domix, tengo una tienda virtual y quiero cotizar Bodega B2B y despachos.',
  },
  {
    id: 'local',
    tabLabel: 'Comercios, Restaurantes & Farmacias',
    badge: 'Domicilios Express · Isla y Continente',
    title: 'Entregas puerta a puerta en minutos con seguimiento en vivo',
    description:
      'Restaurantes, droguerías, minimarkets y locales físicos conectan cada venta con repartidores verificados, ruta GPS en tiempo real y PIN o foto de entrega.',
    photo: '/fotos/farmacia.webp',
    photoAlt: 'Farmacia entregando un pedido a un repartidor de Domix',
    statValue: 'Desde $6.000',
    statLabel: 'Turbo < 20 min por +$3.500',
    bullets: [
      'Rutas masivas multi-parada de 1 a 60 entregas programadas',
      'Tu cliente sigue al repartidor en vivo sin instalar nada',
      'Botón directo WhatsApp, Nequi, PSE, Daviplata o tarjetas',
    ],
    appPath: '/masiva',
    ctaLabel: 'Programar envíos',
    waText: 'Hola Domix, tengo un comercio local y necesito domicilios o rutas diarias.',
  },
  {
    id: 'importador',
    tabLabel: 'Importadores & Carga Cali',
    badge: 'Corredor Buenaventura ⇄ Cali',
    title: 'Cajas, repuestos, suministros y traslados ejecutivos todos los días',
    description:
      'Importadores y distribuidores en el corredor Pacífico cotizan encomiendas por medidas y peso exactos, además de reservar tu puesto en carro placa blanca con pase QR.',
    photo: '/fotos/puerto.webp',
    photoAlt: 'Corredor vial Buenaventura Cali para carga y transporte ejecutivo',
    statValue: 'Desde $26.000',
    statLabel: 'Encomiendas verificadas · Puesto $70.000',
    bullets: [
      'Calculadora 3D de cajas (largo, alto, ancho y peso en kg)',
      'Reserva tu asiento a Cali abonando solo el 30% ($21.000)',
      'Confirmaciones y tracking por WhatsApp Utility y SMS',
    ],
    appPath: '/cali/encomienda',
    ctaLabel: 'Cotizar caja o viaje',
    waText: 'Hola Domix, necesito cotizar envío de mercancía o transporte en el corredor Cali.',
  },
  {
    id: 'corporativo',
    tabLabel: 'Empresas, Mandados & Diligencias',
    badge: 'Gestión Operativa · Pago Previo',
    title: 'Compras, documentos, radicados y filas resueltas por tarifa transparente',
    description:
      'Oficinas, ferreterías, inmobiliarias y equipos administrativos delegan diligencias urbanas sabiendo exactamente cuánto cuesta antes de confirmar.',
    photo: '/fotos/equipo.webp',
    photoAlt: 'Equipo Domix para mandados y diligencias de empresas',
    statValue: '$5.000 base',
    statLabel: '15 min de espera incluidos + $250/min extra',
    bullets: [
      'Foto adjunta de compra o radicado y recibo instantáneo',
      'Reparto claro y transparente con pago previo en línea o Saldo Domix',
      'Soporte directo para cuentas empresariales en el panel',
    ],
    appPath: '/pedir?tipo=mandado',
    ctaLabel: 'Pedir mandado ahora',
    waText: 'Hola Domix, necesito activar cuenta empresarial para mensajería y diligencias.',
  },
];

const CALI_PUESTO = liquidacionPuestoCali(PRECIO_PUESTO_REFERENCIA);

export function Landing() {
  const [rastrear, setRastrear] = useState(false);
  const [pickup, setPickup] = useState('');
  const [dropoff, setDropoff] = useState('');
  const [wompiOnline, setWompiOnline] = useState(true);
  const [activeVariantId, setActiveVariantId] = useState<BusinessVariant['id']>('ecommerce');
  const [simUnits, setSimUnits] = useState(100);
  const [simCity, setSimCity] = useState<'Buenaventura' | 'Cali'>('Buenaventura');

  const activeVariant =
    BUSINESS_VARIANTS.find((v) => v.id === activeVariantId) ?? BUSINESS_VARIANTS[0];
  const simQuote = cotizarAlmacenamientoB2B({
    unidadesAlmacenadas: simUnits,
    tarifaUnidadMes: 1000,
    despachosEstimados: 15,
    tarifaDomicilioUnitario: 6000,
  });

  useEffect(() => {
    const apiBase = (
      (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_API_URL ||
      'https://api.domixmensajeria.com'
    ).replace(/\/$/, '');
    const controller = new AbortController();
    fetch(`${apiBase}/api/status`, { signal: controller.signal, credentials: 'omit' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { integrations?: { wompi_checkout?: boolean } } | null) => {
        if (data?.integrations && typeof data.integrations.wompi_checkout === 'boolean') {
          setWompiOnline(data.integrations.wompi_checkout);
        }
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, []);
  const query = new URLSearchParams();
  if (pickup.trim()) query.set('from', pickup.trim());
  if (dropoff.trim()) query.set('to', dropoff.trim());
  const pedirHref = `${appUrl('cliente', '/pedir')}${query.toString() ? `?${query.toString()}` : ''}`;

  const handleQuoteSubmit = (e: FormEvent) => {
    e.preventDefault();
    trackDomixEvent({
      eventName: 'Search',
      metadata: { pickup: pickup.trim(), dropoff: dropoff.trim(), section: 'landing_hero' },
    });
    window.location.href = pedirHref;
  };
  return (
    <>
      <div className={styles.s1}>
        <div className={styles.s2}>
          <div className={styles.s3}>
            <div className={styles.s4}>
              <span className={styles.s5}>
                <svg
                  aria-hidden="true"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={styles.s6}
                >
                  <path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"></path>
                </svg>
              </span>
              <span>
                Turbo, menos de 20 min por {copFormatter(DEFAULT_RULES.turboFee)} más ·{' '}
                {wompiOnline ? 'Paga con Saldo Domix o en línea' : 'Pago previo requerido'}
              </span>
            </div>
          </div>
          <header className={styles.floatingHeader}>
            <div className={styles.s7}>
              <img src={img_d1b9d809} alt="Domix" className={styles.s8} />
              <a
                href={appUrl('cliente', '/')}
                data-track-event="InitiateCheckout"
                data-track-label="Hero Pedir"
                className={styles.s10}
              >
                <span>Pedir</span>
              </a>
            </div>
          </header>
          <section>
            <div className={styles.s11}>
              <div
                style={{ position: 'relative', overflow: 'hidden', background: '#F3E9DA' }}
                className={styles.hero}
              >
                <img
                  src={img_5899e530}
                  alt="Repartidor de Domix con una caja"
                  fetchPriority="high"
                  decoding="async"
                  style={{ objectFit: 'cover' }}
                  className={styles.hfoto}
                />
                <div aria-hidden="true" className={styles.hfade}></div>
                <div
                  style={{ boxSizing: 'border-box', display: 'flex', flexDirection: 'column' }}
                  className={styles.htxt}
                >
                  <h1 className={styles.s12}>Tú lo necesitas, nosotros lo llevamos</h1>
                  <p className={styles.s13}>
                    Domicilios, mandados, viajes a Cali y distribución B2B en Buenaventura y Cali.
                  </p>
                  <div role="group" aria-label="Qué quieres hacer" className={styles.modo}>
                    <button
                      type="button"
                      aria-pressed={!rastrear}
                      onClick={() => setRastrear(false)}
                    >
                      Pedir
                    </button>
                    <button type="button" aria-pressed={rastrear} onClick={() => setRastrear(true)}>
                      Rastrear
                    </button>
                  </div>
                  {rastrear ? (
                    <div className={styles.s14}>
                      <Rastreo id="codigo-inicio" />
                    </div>
                  ) : (
                    <form onSubmit={handleQuoteSubmit} className={styles.s14}>
                      <label className={styles.s15}>
                        <span className={styles.s16}></span>
                        <input
                          value={pickup}
                          onChange={(e) => setPickup(e.target.value)}
                          placeholder="¿Dónde recogemos?"
                          aria-label="Dónde recogemos"
                          className={styles.s17}
                        />
                      </label>
                      <span className={styles.s18}></span>
                      <label className={styles.s15}>
                        <span className={styles.s19}></span>
                        <input
                          value={dropoff}
                          onChange={(e) => setDropoff(e.target.value)}
                          placeholder="¿A dónde va?"
                          aria-label="A dónde va"
                          className={styles.s17}
                        />
                      </label>
                      <button
                        type="submit"
                        className={styles.s20}
                        style={{ border: 0, cursor: 'pointer', font: 'inherit' }}
                      >
                        Ver el precio
                      </button>
                    </form>
                  )}
                </div>
              </div>
            </div>
          </section>
          <Audiencias />
          <Servicios />
          <section id="variantes" className={styles.variantSection}>
            <div className={styles.s25} style={{ paddingTop: '76px', paddingBottom: '76px' }}>
              <div className={styles.sectionEyebrow}>
                <Sparkles size={15} strokeWidth={2.2} />
                <span>Soluciones por tipo de negocio</span>
              </div>
              <h2 className={styles.s26}>Elige cómo opera tu negocio con Domix</h2>
              <p className={styles.variantLead}>
                Tiendas virtuales, comercios de barrio, importadores y oficinas.
              </p>

              <div role="tablist" aria-label="Variantes de negocio" className={styles.variantTabs}>
                {BUSINESS_VARIANTS.map((variant) => {
                  const isActive = variant.id === activeVariant.id;
                  const Icon =
                    variant.id === 'ecommerce'
                      ? ShoppingBag
                      : variant.id === 'local'
                        ? Store
                        : variant.id === 'importador'
                          ? Truck
                          : Building2;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveVariantId(variant.id)}
                      className={`${styles.variantTab} ${isActive ? styles.variantTabActive : ''}`}
                    >
                      <Icon size={16} strokeWidth={2} />
                      <span>{variant.tabLabel}</span>
                    </button>
                  );
                })}
              </div>

              <div role="tabpanel" className={styles.variantStage}>
                <div className={styles.variantMedia}>
                  <img
                    src={activeVariant.photo}
                    alt={activeVariant.photoAlt}
                    loading="lazy"
                    decoding="async"
                    className={styles.variantImg}
                  />
                  <div className={styles.variantScrim} aria-hidden="true" />
                  <div className={styles.variantOverlay}>
                    <span className={styles.variantPhotoBadge}>{activeVariant.badge}</span>
                    <div className={styles.variantStatCard}>
                      <strong>{activeVariant.statValue}</strong>
                      <span>{activeVariant.statLabel}</span>
                    </div>
                  </div>
                </div>

                <div className={styles.variantBody}>
                  <h3 className={styles.variantTitle}>{activeVariant.title}</h3>
                  <p className={styles.variantDesc}>{activeVariant.description}</p>
                  <ul className={styles.variantList}>
                    {activeVariant.bullets.map((bullet) => (
                      <li key={bullet}>
                        <CheckCircle2 size={17} strokeWidth={2.2} className={styles.variantCheck} />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                  <div className={styles.variantActions}>
                    <a
                      href={appUrl('cliente', activeVariant.appPath)}
                      data-track-event="InitiateCheckout"
                      data-track-label={`Variante ${activeVariant.id}`}
                      className={styles.s10}
                    >
                      <span>{activeVariant.ctaLabel}</span>
                      <ArrowUpRight size={17} strokeWidth={2.1} />
                    </a>
                    <a
                      href={`https://wa.me/573157924906?text=${encodeURIComponent(activeVariant.waText)}`}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() =>
                        trackWhatsAppClick({
                          href: `https://wa.me/573157924906?text=${encodeURIComponent(activeVariant.waText)}`,
                          label: `WhatsApp Variante ${activeVariant.id}`,
                          section: 'variantes',
                        })
                      }
                      className={styles.s102}
                    >
                      <span>Asesor por WhatsApp</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <Vitrina />
          <section>
            <div className={styles.s25}>
              <div className={styles.s50}>
                <div className={styles.s51}>
                  <div className={styles.s52}>
                    <img
                      src={img_1cfcea97}
                      alt="Vista 3D real de Buenaventura"
                      loading="lazy"
                      decoding="async"
                      className={styles.s53}
                    />
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 640 860"
                      width="640"
                      height="860"
                      fill="none"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className={styles.s54}
                    >
                      <path
                        d="M116.3 820.7L121.9 815L128.3 809.2L142.2 792.9L144 789.8L144.7 788.1L144.4 786.4L142.9 784.6L135 778.2L116.7 761.8L114.7 759.9L113.5 757.6L113.3 755.3L112.4 744.8L109.3 722.5L106.9 702.8L106.2 689.9L106.7 687.4L107.9 683.4L111 675.3L116.2 664L127.4 644.1L135.8 631.7L141.6 621.5L156.9 602.4L160.1 597.7L163.8 590.9L166.8 582.9L175.7 571.2L178.1 567.4L184.2 556.3L205.8 519.9L209.3 513L212.6 507.4L224 486L226.5 480.9L230.1 470.8L232.6 463.9L239 451.3L245.4 436L248.7 427.7L251.4 418.5L252.3 410.8L254 405L253.5 403L251.9 395.4L251.3 387.6L247.4 370.8L245.2 355.6L245.2 352.6L247 348L246.7 345.6L243.8 334.3L240.8 326.3L236.4 317.2L235.5 313.5L232.6 302L230.5 291.4L228.5 282L225.7 270.1L225 263.8L223.5 256.7L223.2 250.4L219.6 227.3L217.9 206.9L216.3 199.8L214.7 190.3L214.3 182L213.1 176.2L211.7 169L210.9 163.7L208.7 154.2L204.3 136.9L203.2 131.8L203.2 128.7L202.8 128.1L201.1 126L198.2 121.3L195.5 117.3L193.1 114.6L191.7 113.4L187.5 110.1L182.5 104.4L181.1 103L178 100.5L176 98.2L173.6 96L172.9 94.5L170.8 86.9L170.7 85.4L171.2 83.3L171.6 81.7L172 80.9L172.7 80.4L175.3 79.4L185.9 76.7L189.9 75.8"
                        stroke="#FFFFFF"
                        strokeWidth="10"
                        opacity=".95"
                      ></path>
                      <path
                        d="M116.3 820.7L121.9 815L128.3 809.2L142.2 792.9L144 789.8L144.7 788.1L144.4 786.4L142.9 784.6L135 778.2L116.7 761.8L114.7 759.9L113.5 757.6L113.3 755.3L112.4 744.8L109.3 722.5L106.9 702.8L106.2 689.9L106.7 687.4L107.9 683.4L111 675.3L116.2 664L127.4 644.1L135.8 631.7L141.6 621.5L156.9 602.4L160.1 597.7L163.8 590.9L166.8 582.9L175.7 571.2L178.1 567.4L184.2 556.3L205.8 519.9L209.3 513L212.6 507.4L224 486L226.5 480.9L230.1 470.8L232.6 463.9L239 451.3L245.4 436L248.7 427.7L251.4 418.5L252.3 410.8L254 405L253.5 403L251.9 395.4L251.3 387.6L247.4 370.8L245.2 355.6L245.2 352.6L247 348L246.7 345.6L243.8 334.3L240.8 326.3L236.4 317.2L235.5 313.5L232.6 302L230.5 291.4L228.5 282L225.7 270.1L225 263.8L223.5 256.7L223.2 250.4L219.6 227.3L217.9 206.9L216.3 199.8L214.7 190.3L214.3 182L213.1 176.2L211.7 169L210.9 163.7L208.7 154.2L204.3 136.9L203.2 131.8L203.2 128.7L202.8 128.1L201.1 126L198.2 121.3L195.5 117.3L193.1 114.6L191.7 113.4L187.5 110.1L182.5 104.4L181.1 103L178 100.5L176 98.2L173.6 96L172.9 94.5L170.8 86.9L170.7 85.4L171.2 83.3L171.6 81.7L172 80.9L172.7 80.4L175.3 79.4L185.9 76.7L189.9 75.8"
                        stroke="#0E2238"
                        strokeWidth="6"
                        pathLength="1"
                        strokeDasharray="1"
                        strokeDashoffset="0"
                        className={styles.s55}
                      ></path>
                    </svg>
                    <div className={styles.s56}>
                      <span className={styles.s57}></span>
                      <span className={styles.s58}>
                        <img
                          src={img_77f2e2c3}
                          alt="Repartidor"
                          loading="lazy"
                          decoding="async"
                          className={styles.s59}
                        />
                      </span>
                    </div>
                    <div className={styles.s60}>
                      <span className={styles.s61}>
                        <svg
                          aria-hidden="true"
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className={styles.s62}
                        >
                          <path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"></path>
                          <path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
                        </svg>
                      </span>
                    </div>
                    <span className={styles.s63}>© OpenStreetMap</span>
                  </div>
                  <span className={styles.s64}>© OpenStreetMap</span>
                  <div className={styles.s65}>
                    <div className={styles.s66}>
                      <h3 className={styles.s67}>Toda Buenaventura</h3>
                      <p className={styles.s49}>Isla y Continente, calle por calle.</p>
                    </div>
                  </div>
                </div>
                <div className={styles.s68}>
                  <div className={styles.s69}>
                    <div className={styles.s70}>
                      <h3 className={styles.s71}>Solo tú tienes el PIN</h3>
                      <p className={styles.s72}>
                        Llega a tu WhatsApp y a la app. Sin él, nadie recibe por ti.
                      </p>
                    </div>
                    <div className={styles.s73}>
                      <span className={styles.s74}>7</span>
                      <span className={styles.s74}>2</span>
                      <span className={styles.s74}>9</span>
                      <span className={styles.s74}>1</span>
                    </div>
                    <div className={styles.s75}>
                      <div className={styles.s76}>
                        <img
                          src={img_57f7058d}
                          alt="Candado"
                          loading="lazy"
                          decoding="async"
                          className={styles.s77}
                        />
                      </div>
                    </div>
                  </div>
                  <div className={styles.s78}>
                    <div className={styles.s79}>
                      <h3 className={styles.s71}>Te avisamos de todo</h3>
                      <p className={styles.s80}>
                        Cada cambio llega a tu celular, aunque la app esté cerrada.
                      </p>
                    </div>
                    <div className={styles.s81}>
                      <div className={styles.s82}>
                        <img
                          src={img_87a3fe6c}
                          alt="Campana"
                          loading="lazy"
                          decoding="async"
                          className={styles.s77}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
          <section id="cali" className={styles.s83}>
            <img
              src={img_2c12fdf6}
              alt="Buque de contenedores visto desde el aire"
              loading="lazy"
              decoding="async"
              style={{ objectFit: 'cover' }}
              className={styles.barco}
            />
            <div className={styles.s84}>
              <div className={styles.s85}>
                <h2 className={styles.s26}>Buenaventura a Cali, con tu puesto apartado</h2>
                <p className={styles.s86}>
                  Eliges tu puesto viendo el carro desde arriba, abonas el 30% en línea y pagas el
                  resto al subir. Entras con tu pase de abordar.
                </p>
                <div className={styles.s87}>
                  <svg
                    role="img"
                    aria-label="Carretera real de Buenaventura a Cali"
                    width="230"
                    height="180"
                    viewBox="0 0 230 180"
                    fill="none"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path
                      d="M28.1 16.4L27.2 15.4L32.1 15.4L35.8 17.9L38.1 17.3L41.9 19.4L43.5 18.1L45.0 18.7L49.9 16.6L52.4 14.0L54.2 15.6L58.2 17.0L62.4 16.0L69.4 17.2L72.1 16.4L74.0 17.3L78.9 18.2L81.5 21.2L85.1 18.5L87.7 18.4L86.4 21.3L88.6 24.1L94.4 21.9L97.3 21.0L104.1 22.0L109.3 28.6L109.7 31.4L113.5 36.9L114.9 41.3L116.2 46.5L119.7 48.5L121.6 51.9L130.2 53.7L135.3 50.3L138.2 51.9L143.1 53.5L152.1 55.4L154.2 57.6L155.2 60.5L153.5 68.4L151.6 73.8L148.3 78.1L147.0 86.5L145.0 89.1L146.5 92.7L145.3 98.5L148.7 101.6L148.9 107.6L148.9 113.1L152.2 113.6L154.3 118.7L156.2 123.3L161.3 123.6L166.4 128.1L172.2 127.9L173.7 130.5L171.9 134.5L169.7 136.8L170.0 140.9L168.9 143.3L172.2 149.4L173.0 154.1L175.7 151.9L176.0 155.8L180.2 157.9L182.9 163.7L187.4 165.7L191.2 166.0L194.9 164.6L198.0 165.8L202.8 163.6"
                      stroke="rgba(255,255,255,.16)"
                      strokeWidth="9"
                    ></path>
                    <path
                      d="M28.1 16.4L27.2 15.4L32.1 15.4L35.8 17.9L38.1 17.3L41.9 19.4L43.5 18.1L45.0 18.7L49.9 16.6L52.4 14.0L54.2 15.6L58.2 17.0L62.4 16.0L69.4 17.2L72.1 16.4L74.0 17.3L78.9 18.2L81.5 21.2L85.1 18.5L87.7 18.4L86.4 21.3L88.6 24.1L94.4 21.9L97.3 21.0L104.1 22.0L109.3 28.6L109.7 31.4L113.5 36.9L114.9 41.3L116.2 46.5L119.7 48.5L121.6 51.9L130.2 53.7L135.3 50.3L138.2 51.9L143.1 53.5L152.1 55.4L154.2 57.6L155.2 60.5L153.5 68.4L151.6 73.8L148.3 78.1L147.0 86.5L145.0 89.1L146.5 92.7L145.3 98.5L148.7 101.6L148.9 107.6L148.9 113.1L152.2 113.6L154.3 118.7L156.2 123.3L161.3 123.6L166.4 128.1L172.2 127.9L173.7 130.5L171.9 134.5L169.7 136.8L170.0 140.9L168.9 143.3L172.2 149.4L173.0 154.1L175.7 151.9L176.0 155.8L180.2 157.9L182.9 163.7L187.4 165.7L191.2 166.0L194.9 164.6L198.0 165.8L202.8 163.6"
                      stroke="#EBD9BC"
                      strokeWidth="2.6"
                    ></path>
                    <circle
                      cx="28.1"
                      cy="16.4"
                      r="6"
                      fill="#0D1D2F"
                      stroke="#EBD9BC"
                      strokeWidth="3"
                    ></circle>
                    <circle cx="202.8" cy="163.6" r="7" fill="#EBD9BC"></circle>
                  </svg>
                  <div className={styles.s68}>
                    <div>
                      <div className={styles.s88}>Sales de</div>
                      <div className={styles.s89}>Muelle El Piñal</div>
                    </div>
                    <div>
                      <div className={styles.s88}>Llegas a</div>
                      <div className={styles.s89}>Terminal de Cali</div>
                    </div>
                    <div className={styles.s90}>117 km, cerca de 2 horas</div>
                  </div>
                </div>
                <div className={styles.s91}>
                  <div className={styles.s92}>
                    <span className={styles.s90}>Tu puesto</span>
                    <span className={styles.s93}>{copFormatter(CALI_PUESTO.precio)}</span>
                    <span className={styles.s94}>
                      {copFormatter(CALI_PUESTO.abono30)} hoy, {copFormatter(CALI_PUESTO.saldo70)}{' '}
                      al subir
                    </span>
                    <span className={styles.s95}>
                      <a href={appUrl('cliente', '/cali')} className={styles.s96}>
                        <span>Ver salidas</span>
                      </a>
                    </span>
                  </div>
                  <div className={styles.s92}>
                    <span className={styles.s90}>Tu paquete, desde</span>
                    <span className={styles.s93}>
                      {copFormatter(DEFAULT_TARIFA_ENCOMIENDA_CALI.baseMinima)}
                    </span>
                    <span className={styles.s94}>Según medidas, peso y valor</span>
                    <span className={styles.s95}>
                      <a href={appUrl('cliente', '/cali/encomienda')} className={styles.s97}>
                        <span>Cotizar</span>
                      </a>
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </section>
          <section id="comercios">
            <div className={styles.s25}>
              <div className={styles.s98}>
                <div className={styles.s99}>
                  <h2 className={styles.s26}>Distribución Masiva y Almacenamiento B2B</h2>
                  <p className={styles.s100}>
                    ¿Tu tienda vende desde Cali u otra ciudad hacia Buenaventura? Guardamos tu stock
                    desde $1.000/unidad con registro fotográfico y entregamos desde 1 envío sin
                    exigir mínimos de 100 al día.
                  </p>
                  <div className={styles.s101}>
                    <a
                      href={appUrl('cliente', '/masiva')}
                      data-track-event="Lead"
                      data-track-label="Programar Distribucion B2B"
                      className={styles.s10}
                    >
                      <span>Programar distribución</span>
                    </a>
                    <a href="https://wa.me/573157924906" className={styles.s102}>
                      <span>WhatsApp</span>
                      <svg
                        aria-hidden="true"
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className={styles.s62}
                      >
                        <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"></path>
                      </svg>
                    </a>
                  </div>
                </div>
                <div className={styles.s103}>
                  <div className={styles.s104}>
                    <img
                      src={img_f56f6ab7}
                      alt="Lote de cajas sobre una estiba"
                      loading="lazy"
                      decoding="async"
                      className={styles.s77}
                    />
                  </div>
                </div>
                <div className={styles.s105}>
                  <div className={styles.s106}>
                    <div className={styles.s107}>1 a 4 envíos</div>
                    <div className={styles.s108}>$6.000</div>
                    <div className={styles.s109}>cada uno</div>
                  </div>
                  <div className={styles.s106}>
                    <div className={styles.s107}>5 a 9 envíos</div>
                    <div className={styles.s108}>$5.000</div>
                    <div className={styles.s109}>cada uno</div>
                  </div>
                  <div className={styles.s106}>
                    <div className={styles.s107}>10 a 19 envíos</div>
                    <div className={styles.s108}>$4.500</div>
                    <div className={styles.s109}>cada uno</div>
                  </div>
                  <div className={styles.s110}>
                    <div className={styles.s111}>20 o más envíos</div>
                    <div className={styles.s108}>$4.000</div>
                    <div className={styles.s112}>cada uno</div>
                  </div>
                </div>

                <div className={styles.b2bSimCard}>
                  <div className={styles.b2bSimTop}>
                    <div>
                      <span className={styles.b2bSimEyebrow}>Cotizador B2B instantáneo</span>
                      <h3 className={styles.b2bSimTitle}>Simula tu bodegaje mensual</h3>
                    </div>
                    <div className={styles.b2bCitySwitch} role="group" aria-label="Bodega destino">
                      {(['Buenaventura', 'Cali'] as const).map((city) => (
                        <button
                          key={city}
                          type="button"
                          onClick={() => setSimCity(city)}
                          className={`${styles.b2bCityBtn} ${simCity === city ? styles.b2bCityBtnActive : ''}`}
                        >
                          {city}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className={styles.b2bPresetRow}>
                    {[50, 100, 300, 500].map((qty) => (
                      <button
                        key={qty}
                        type="button"
                        onClick={() => setSimUnits(qty)}
                        className={`${styles.b2bUnitBtn} ${simUnits === qty ? styles.b2bUnitBtnActive : ''}`}
                      >
                        {qty} uds
                      </button>
                    ))}
                  </div>

                  <div className={styles.b2bSimFooter}>
                    <div>
                      <span className={styles.b2bSimMeta}>
                        Estimado en {simCity} ({simUnits} unidades · acta + foto)
                      </span>
                      <strong className={styles.b2bSimTotal}>
                        {copFormatter(simQuote.costoBodegajeMes)} <small>/ mes</small>
                      </strong>
                    </div>
                    <a
                      href={`https://wa.me/573157924906?text=${encodeURIComponent(`Hola Domix, simule en negocios.domixmensajeria.com bodegaje en ${simCity} para ${simUnits} unidades (${copFormatter(simQuote.costoBodegajeMes)}/mes).`)}`}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() =>
                        trackWhatsAppClick({
                          href: 'https://wa.me/573157924906',
                          label: 'Simulador B2B Landing',
                          section: 'comercios',
                        })
                      }
                      className={styles.b2bSimCta}
                    >
                      <span>Activar bodega</span>
                      <ArrowUpRight size={16} strokeWidth={2.2} />
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </section>
          <section id="conductores" className={styles.s41}>
            <div className={styles.s25}>
              <div className={styles.s113}>
                <h2 className={styles.s26}>Tu vehículo, tu horario</h2>
                <a
                  href={appUrl('operadores', '/registro')}
                  data-track-event="CompleteRegistration"
                  data-track-label="Trabajar con Domix"
                  className={styles.s10}
                >
                  <span>Quiero trabajar con Domix</span>
                </a>
              </div>
              <div className={styles.s114}>
                <a href={appUrl('operadores', '/registro')} className={styles.s115}>
                  <span className={styles.s116}>Moto</span>
                  <span className={styles.s117}>Domicilios, mandados y Retos Express.</span>
                  <span className={styles.s118}>
                    <img
                      src={ico_mensajeria}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className={styles.vehiculo}
                    />
                  </span>
                  <span className={styles.s121}>
                    <span className={styles.s122}>60%</span>
                    <span className={styles.s123}>de cada servicio es tuyo</span>
                  </span>
                </a>
                <a href={appUrl('operadores', '/registro')} className={styles.s115}>
                  <span className={styles.s116}>Placa blanca</span>
                  <span className={styles.s117}>Ida y regreso entre Buenaventura y Cali.</span>
                  <span className={styles.s118}>
                    <img
                      src={ico_viajes}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className={styles.vehiculo}
                    />
                  </span>
                  <span className={styles.s121}>
                    <span className={styles.s122}>$63.000</span>
                    <span className={styles.s123}>limpios por pasajero</span>
                  </span>
                </a>
              </div>
              <p className={styles.s126}>
                Retos por meta de viajes y pagos cada 48 horas a Nequi, Daviplata o Bancolombia.
              </p>
            </div>
          </section>
          <section>
            <div className={styles.s25}>
              <div className={styles.s127}>
                <div className={styles.s128}>
                  <h2 className={styles.s26}>Antes de pedir</h2>
                </div>
                <div className={styles.s129}>
                  <details open className={styles.s130}>
                    <summary className={styles.s131}>¿Necesito crear una cuenta?</summary>
                    <p className={styles.s132}>
                      Sin contraseñas. Escribes tu celular y te llega un código de verificación por
                      WhatsApp o SMS, o entras directo con tu cuenta de Google.
                    </p>
                  </details>
                  <details className={styles.s130}>
                    <summary className={styles.s131}>¿Cómo pago?</summary>
                    <p className={styles.s132}>
                      Todos los servicios operan con pago previo obligatorio usando tu Saldo Domix o
                      Pasarela segura (Nequi, PSE, Bancolombia, Daviplata o tarjeta).
                    </p>
                  </details>
                  <details className={styles.s130}>
                    <summary className={styles.s131}>¿Dónde entregan?</summary>
                    <p className={styles.s132}>
                      En la Isla Cascajal y el Continente, en Buenaventura. A Cali salimos con placa
                      blanca, ida y regreso.
                    </p>
                  </details>
                  <details className={styles.s130}>
                    <summary className={styles.s131}>¿Y si cancelo mi viaje a Cali?</summary>
                    <p className={styles.s132}>
                      Cancelas desde tu ticket. Si tienes dudas con el abono, escríbenos por
                      WhatsApp.
                    </p>
                  </details>
                </div>
              </div>
            </div>
          </section>
          <section>
            <div className={styles.s133}>
              <div
                style={{
                  position: 'relative',
                  overflow: 'hidden',
                  borderRadius: '40px',
                  background: '#0E2238',
                  color: '#FFFFFF',
                  boxSizing: 'border-box',
                }}
                className={styles.fin}
              >
                <img
                  src={img_d1bd57e2}
                  alt="Puerta abierta con un jardín al fondo"
                  loading="lazy"
                  decoding="async"
                  style={{ objectFit: 'cover' }}
                  className={styles.fimg}
                />
                <div aria-hidden="true" className={styles.fbol}>
                  <div className={styles.s134}>
                    <img
                      src={img_ba504eb2}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className={styles.s77}
                    />
                  </div>
                </div>
                <div style={{ boxSizing: 'border-box' }} className={styles.ftx}>
                  <h2 className={styles.s26}>Toca la puerta cuando tú digas</h2>
                  <p className={styles.s135}>Tu primer pedido toma menos de un minuto.</p>
                  <div className={styles.s136}>
                    <a href={appUrl('cliente', '/')} className={styles.s96}>
                      <span>Pedir ahora</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </section>
          <Pie />
        </div>
        <BotonWhatsApp />
        <nav aria-label="Menú rápido" className={styles.mobileFloatingDock}>
          <a href="#servicios">Servicios</a>
          <a href="#variantes">Negocios</a>
          <a href="#seguimiento">Rastrear</a>
          <a href="#cali">Cali</a>
          <a href="#conductores">Conducir</a>
          <a href={appUrl('cliente', '/')} className={styles.mobileDockCta}>
            Pedir →
          </a>
        </nav>
      </div>
    </>
  );
}
