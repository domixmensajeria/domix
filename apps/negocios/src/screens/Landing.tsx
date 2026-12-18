import { Suspense, lazy, useEffect, useState, type FormEvent } from 'react';
import { ArrowUpRight } from 'lucide-react';
import {
  DEFAULT_PER_SERVICE,
  DEFAULT_RULES,
  DEFAULT_TARIFA_ENCOMIENDA_CALI,
  PRECIO_PUESTO_REFERENCIA,
  copFormatter,
  liquidacionPuestoCali,
} from '@domix/core';
import {
  img_1cfcea97,
  img_2c12fdf6,
  img_36b4c297,
  img_48c4a99e,
  img_49809b3d,
  img_57f7058d,
  img_5899e530,
  img_77f2e2c3,
  img_87a3fe6c,
  img_ba504eb2,
  img_bc39efbf,
  img_c43c287c,
  img_d1b9d809,
  img_d1bd57e2,
  img_f2f43f45,
  img_f56f6ab7,
} from '@domix/assets';
import { appUrl } from '@domix/core/links';
import { trackDomixEvent } from '@domix/ui';
import styles from './Landing.module.css';

const Pedir = lazy(() => import('./Pedir').then((m) => ({ default: m.Pedir })));
const Pago = lazy(() => import('./Pago').then((m) => ({ default: m.Pago })));
const Seguimiento = lazy(() => import('./Seguimiento').then((m) => ({ default: m.Seguimiento })));

const PhoneMockFallback = () => (
  <div
    style={{
      width: '100%',
      minHeight: 540,
      borderRadius: 32,
      background: '#FAF8F4',
    }}
  />
);

const CALI_PUESTO = liquidacionPuestoCali(PRECIO_PUESTO_REFERENCIA);

export function Landing() {
  const [pickup, setPickup] = useState('');
  const [dropoff, setDropoff] = useState('');
  const [wompiOnline, setWompiOnline] = useState(true);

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
                {wompiOnline ? 'Pago previo Saldo Domix y Wompi activo' : 'Pago previo requerido'}
              </span>
            </div>
          </div>
          <header>
            <div className={styles.s7}>
              <img src={img_d1b9d809} alt="Domix" className={styles.s8} />
              <nav
                aria-label="Principal"
                style={{
                  display: 'flex',
                  gap: '28px',
                  fontSize: '15px',
                  fontWeight: '600',
                  flex: '1 1 0',
                  minWidth: '0',
                  justifyContent: 'center',
                }}
                className={styles.enl}
              >
                <a href="#servicios" className={styles.s9}>
                  Servicios
                </a>
                <a href="#cali" className={styles.s9}>
                  Cali
                </a>
                <a href="#comercios" className={styles.s9}>
                  Comercios
                </a>
                <a href="#conductores" className={styles.s9}>
                  Conductores
                </a>
              </nav>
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
                </div>
                <div
                  style={{
                    background: '#FFFFFF',
                    borderRadius: '24px',
                    boxShadow:
                      '0 0 0 1px rgba(14,34,56,.06),0 2px 6px rgba(14,34,56,.06),0 24px 48px -20px rgba(14,34,56,.32)',
                    padding: '14px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                  }}
                  className={styles.hcard}
                >
                  <div role="img" aria-label="Moto Domix" className={styles.s21}>
                    <img src={img_c43c287c} alt="" decoding="async" className={styles.s22} />
                  </div>
                  <div>
                    <div className={styles.s23}>Jhon va en camino</div>
                    <div className={styles.s24}>Llega en 8 min</div>
                  </div>
                </div>
              </div>
            </div>
          </section>
          <section id="servicios">
            <div className={styles.s25}>
              <h2 className={styles.s26}>Lo de todos los días, resuelto</h2>
              <div className={styles.s27}>
                <a
                  href={appUrl('cliente', '/pedir')}
                  style={{
                    position: 'relative',
                    overflow: 'hidden',
                    borderRadius: '30px',
                    background: '#F7F5F1',
                    color: '#0E2238',
                    padding: '24px',
                    boxSizing: 'border-box',
                    display: 'flex',
                    flexDirection: 'column',
                    textDecoration: 'none',
                    minHeight: '330px',
                  }}
                  className={styles.svc}
                >
                  <span className={styles.s28}>Domicilios</span>
                  <span className={styles.s29}>
                    Comida, farmacia, mensajería y paquetes urbanos.
                  </span>
                  <span className={styles.s30}>
                    <span style={{ display: 'flex' }} className={styles.svo}>
                      <img
                        src={img_ba504eb2}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className={styles.s31}
                      />
                    </span>
                  </span>
                  <span className={styles.s32}>
                    <span className={styles.s33}>
                      Desde {copFormatter(DEFAULT_PER_SERVICE.domicilio.baseFare)}
                    </span>
                    <span className={styles.s34}>
                      <ArrowUpRight
                        size={19}
                        strokeWidth={1.7}
                        aria-hidden="true"
                        style={{ flexShrink: '0' }}
                      />
                    </span>
                  </span>
                </a>
                <a
                  href={appUrl('cliente', '/pedir?tipo=mandado')}
                  style={{
                    position: 'relative',
                    overflow: 'hidden',
                    borderRadius: '30px',
                    background: '#EBF1E3',
                    color: '#0E2238',
                    padding: '24px',
                    boxSizing: 'border-box',
                    display: 'flex',
                    flexDirection: 'column',
                    textDecoration: 'none',
                    minHeight: '330px',
                  }}
                  className={styles.svc}
                >
                  <span className={styles.s28}>Mandados y trámites</span>
                  <span className={styles.s29}>
                    Compras, filas, EPS y diligencias (15 min base).
                  </span>
                  <span className={styles.s30}>
                    <span style={{ display: 'flex' }} className={styles.svo}>
                      <img
                        src={img_f2f43f45}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className={styles.s35}
                      />
                    </span>
                  </span>
                  <span className={styles.s32}>
                    <span className={styles.s33}>
                      Base {copFormatter(DEFAULT_PER_SERVICE.mandado.baseFare)}
                    </span>
                    <span className={styles.s34}>
                      <ArrowUpRight
                        size={19}
                        strokeWidth={1.7}
                        aria-hidden="true"
                        style={{ flexShrink: '0' }}
                      />
                    </span>
                  </span>
                </a>
                <a
                  href={appUrl('cliente', '/cali')}
                  style={{
                    position: 'relative',
                    overflow: 'hidden',
                    borderRadius: '30px',
                    background: '#F3E9DA',
                    color: '#0E2238',
                    padding: '24px',
                    boxSizing: 'border-box',
                    display: 'flex',
                    flexDirection: 'column',
                    textDecoration: 'none',
                    minHeight: '330px',
                  }}
                  className={styles.svc}
                >
                  <span className={styles.s28}>Viajes a Cali</span>
                  <span className={styles.s29}>
                    Buenaventura ⇄ Cali · aparta con {copFormatter(CALI_PUESTO.abono30)}.
                  </span>
                  <span className={styles.s30}>
                    <span style={{ display: 'flex' }} className={styles.svo}>
                      <div role="img" aria-label="Van a Cali" className={styles.s38}>
                        <img
                          src={img_bc39efbf}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          className={styles.s39}
                        />
                      </div>
                    </span>
                  </span>
                  <span className={styles.s32}>
                    <span className={styles.s33}>{copFormatter(CALI_PUESTO.precio)}</span>
                    <span className={styles.s34}>
                      <ArrowUpRight
                        size={19}
                        strokeWidth={1.7}
                        aria-hidden="true"
                        style={{ flexShrink: '0' }}
                      />
                    </span>
                  </span>
                </a>
                <a
                  href={appUrl('cliente', '/masiva')}
                  style={{
                    position: 'relative',
                    overflow: 'hidden',
                    borderRadius: '30px',
                    background: '#E6EDF3',
                    color: '#0E2238',
                    padding: '24px',
                    boxSizing: 'border-box',
                    display: 'flex',
                    flexDirection: 'column',
                    textDecoration: 'none',
                    minHeight: '330px',
                  }}
                  className={styles.svc}
                >
                  <span className={styles.s28}>Distribución Masiva</span>
                  <span className={styles.s29}>
                    Rutas B2B para tiendas virtuales sin mínimos altos.
                  </span>
                  <span className={styles.s30}>
                    <span style={{ display: 'flex' }} className={styles.svo}>
                      <img
                        src={img_f56f6ab7}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className={styles.s35}
                      />
                    </span>
                  </span>
                  <span className={styles.s32}>
                    <span className={styles.s33}>Desde $4.000</span>
                    <span className={styles.s34}>
                      <ArrowUpRight
                        size={19}
                        strokeWidth={1.7}
                        aria-hidden="true"
                        style={{ flexShrink: '0' }}
                      />
                    </span>
                  </span>
                </a>
                <a
                  href={appUrl('cliente', '/logistica')}
                  style={{
                    position: 'relative',
                    overflow: 'hidden',
                    borderRadius: '30px',
                    background: '#FAEFE5',
                    color: '#0E2238',
                    padding: '24px',
                    boxSizing: 'border-box',
                    display: 'flex',
                    flexDirection: 'column',
                    textDecoration: 'none',
                    minHeight: '330px',
                  }}
                  className={styles.svc}
                >
                  <span className={styles.s28}>Almacenamiento y Distribución</span>
                  <span className={styles.s29}>
                    Guarda tu inventario en bodega y vende desde 1 unidad.
                  </span>
                  <span className={styles.s30}>
                    <span style={{ display: 'flex' }} className={styles.svo}>
                      <img
                        src={img_36b4c297}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className={styles.s31}
                      />
                    </span>
                  </span>
                  <span className={styles.s32}>
                    <span className={styles.s33}>Desde $1.000/ud</span>
                    <span className={styles.s34}>
                      <ArrowUpRight
                        size={19}
                        strokeWidth={1.7}
                        aria-hidden="true"
                        style={{ flexShrink: '0' }}
                      />
                    </span>
                  </span>
                </a>
                <a
                  href={appUrl('cliente', '/cali/encomienda')}
                  style={{
                    position: 'relative',
                    overflow: 'hidden',
                    borderRadius: '30px',
                    background: '#EBF1E3',
                    color: '#0E2238',
                    padding: '24px',
                    boxSizing: 'border-box',
                    display: 'flex',
                    flexDirection: 'column',
                    textDecoration: 'none',
                    minHeight: '330px',
                  }}
                  className={styles.svc}
                >
                  <span className={styles.s28}>Envíos a Cali</span>
                  <span className={styles.s29}>Se cotiza por medidas y peso.</span>
                  <span className={styles.s30}>
                    <span style={{ display: 'flex' }} className={styles.svo}>
                      <span className={styles.s40}>
                        <img
                          src={img_49809b3d}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          className={styles.s31}
                        />
                      </span>
                    </span>
                  </span>
                  <span className={styles.s32}>
                    <span className={styles.s33}>
                      Desde {copFormatter(DEFAULT_TARIFA_ENCOMIENDA_CALI.baseMinima)}
                    </span>
                    <span className={styles.s34}>
                      <ArrowUpRight
                        size={19}
                        strokeWidth={1.7}
                        aria-hidden="true"
                        style={{ flexShrink: '0' }}
                      />
                    </span>
                  </span>
                </a>
              </div>
            </div>
          </section>
          <section className={styles.s41}>
            <div className={styles.s25}>
              <div className={styles.s42}>
                <h2 className={styles.s26}>Pides en un minuto y lo ves llegar</h2>
              </div>
              <div className={styles.s43}>
                <div className={styles.s44}>
                  <div aria-hidden="true" className={styles.s45}>
                    <div className={styles.s46}>
                      <Suspense fallback={<PhoneMockFallback />}>
                        <Pedir />
                      </Suspense>
                    </div>
                  </div>
                  <div className={styles.s47}>
                    <h3 className={styles.s48}>Ves el precio antes</h3>
                    <p className={styles.s49}>Pones las dos direcciones y listo.</p>
                  </div>
                </div>
                <div className={styles.s44}>
                  <div aria-hidden="true" className={styles.s45}>
                    <div className={styles.s46}>
                      <Suspense fallback={<PhoneMockFallback />}>
                        <Pago />
                      </Suspense>
                    </div>
                  </div>
                  <div className={styles.s47}>
                    <h3 className={styles.s48}>Pagas en un toque</h3>
                    <p className={styles.s49}>
                      Pago previo con Saldo Domix o Wompi (Nequi, PSE, tarjeta).
                    </p>
                  </div>
                </div>
                <div className={styles.s44}>
                  <div aria-hidden="true" className={styles.s45}>
                    <div className={styles.s46}>
                      <Suspense fallback={<PhoneMockFallback />}>
                        <Seguimiento />
                      </Suspense>
                    </div>
                  </div>
                  <div className={styles.s47}>
                    <h3 className={styles.s48}>Lo sigues en vivo</h3>
                    <p className={styles.s49}>Sabes quién lo lleva y cuánto le falta.</p>
                  </div>
                </div>
              </div>
            </div>
          </section>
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
                        Ves la cuenta regresiva desde la pantalla bloqueada.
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
                  Eliges el puesto en la van, abonas el 30% y pagas el resto al subir. Tu ticket es
                  un código QR.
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
                    <div role="img" aria-label="Moto Domix" className={styles.s119}>
                      <img
                        src={img_c43c287c}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className={styles.s120}
                      />
                    </div>
                  </span>
                  <span className={styles.s121}>
                    <span className={styles.s122}>70%</span>
                    <span className={styles.s123}>de cada servicio es tuyo</span>
                  </span>
                </a>
                <a href={appUrl('operadores', '/registro')} className={styles.s115}>
                  <span className={styles.s116}>Placa blanca</span>
                  <span className={styles.s117}>Ida y regreso entre Buenaventura y Cali.</span>
                  <span className={styles.s118}>
                    <div role="img" aria-label="Van placa blanca" className={styles.s124}>
                      <img
                        src={img_bc39efbf}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className={styles.s125}
                      />
                    </div>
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
                      Wompi (Nequi, PSE, Bancolombia, Daviplata o tarjeta).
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
          <footer className={styles.s41}>
            <div className={styles.s137}>
              <div className={styles.s138}>
                <img
                  src={img_48c4a99e}
                  alt="Domix Mensajería y Logística"
                  loading="lazy"
                  decoding="async"
                  className={styles.s139}
                />
                <div className={styles.s140}>
                  <div className={styles.s141}>
                    <span className={styles.s142}>Escríbenos</span>
                    <a href="https://wa.me/573157924906" className={styles.s143}>
                      WhatsApp 315 792 4906
                    </a>
                    <a href="https://www.instagram.com/domixmensajeria" className={styles.s143}>
                      Instagram
                    </a>
                    <a href="https://www.facebook.com/domixmensajeria" className={styles.s143}>
                      Facebook
                    </a>
                  </div>
                  <div className={styles.s141}>
                    <span className={styles.s142}>Domix</span>
                    <a href={appUrl('operadores', '/')} className={styles.s143}>
                      Entrar como conductor
                    </a>
                    <a href={appUrl('cliente', '/terminos')} className={styles.s143}>
                      Términos
                    </a>
                    <a href={appUrl('cliente', '/privacidad')} className={styles.s143}>
                      Privacidad
                    </a>
                  </div>
                </div>
              </div>
              <p className={styles.s144}>
                Domix Mensajería &amp; Logística S.A.S., Buenaventura, Valle del Cauca
              </p>
            </div>
          </footer>
        </div>
      </div>
    </>
  );
}
