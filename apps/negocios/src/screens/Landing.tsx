import {
  copFormatter,
  cotizarAlmacenamientoB2B,
  DEFAULT_PER_SERVICE,
  DEFAULT_TARIFA_ENCOMIENDA_CALI,
  liquidacionPuestoCali,
  PRECIO_PUESTO_REFERENCIA,
  cotizarMasiva,
} from '@domix/core';
import { appUrl } from '@domix/core/links';
import { img_d1b9d809 } from '@domix/assets';
import { trackDomixEvent, trackWhatsAppClick } from '@domix/ui';
import { LogosPago } from '@domix/ui/medios';
import {
  ArrowRight,
  ArrowUpRight,
  Boxes,
  Calculator,
  House,
  MessageCircle,
  Moon,
  Plus,
  Sun,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import s from './Landing.module.css';
import { Pie } from './Pie';

const WA =
  'https://wa.me/573157924906?text=Hola%20Domix%2C%20quiero%20cotizar%20env%C3%ADos%20para%20mi%20negocio';
const cali = liquidacionPuestoCali(PRECIO_PUESTO_REFERENCIA);
const cop = copFormatter;

const NEGOCIOS = [
  {
    foto: 'farmacia',
    foco: '50% 30%',
    titulo: 'Tiendas y restaurantes',
    texto: 'Cada venta sale con un repartidor y tu cliente la sigue en vivo.',
    dato: `Desde ${cop(DEFAULT_PER_SERVICE.domicilio.baseFare)}`,
    ruta: '/pedir?tipo=domicilio',
  },
  {
    foto: 'bodega',
    foco: '50% 40%',
    titulo: 'Tiendas virtuales',
    texto: 'Guardamos tu inventario en Buenaventura o Cali y despachamos desde una venta.',
    dato: 'Desde $1.000 por unidad al mes',
    ruta: '/logistica',
  },
  {
    foto: 'encomienda',
    foco: '50% 30%',
    titulo: 'Envíos a Cali',
    texto: 'Cajas y repuestos por medidas y peso, con rastreo por etapas.',
    dato: `Desde ${cop(DEFAULT_TARIFA_ENCOMIENDA_CALI.baseMinima)}`,
    ruta: '/cali/encomienda',
  },
  {
    foto: 'tienda',
    foco: '50% 30%',
    titulo: 'Oficinas',
    texto: 'Documentos, radicados, compras y filas con el precio claro desde el inicio.',
    dato: `Base ${cop(DEFAULT_PER_SERVICE.mandado.baseFare)}`,
    ruta: '/pedir?tipo=mandado',
  },
];

const PASOS = [
  ['Subes las entregas', 'Una por una o hasta 60 en la misma ruta.'],
  ['Pagas en línea', 'Ves el total antes de confirmar.'],
  ['Tu cliente la sigue', 'Mapa en vivo, y se entrega con PIN.'],
];

const PREGUNTAS = [
  [
    '¿Necesito crear una cuenta?',
    'Solo tu celular. Te llega un código por WhatsApp o SMS, o entras con Google.',
  ],
  [
    '¿Cómo pago?',
    'En línea con tarjeta, Nequi, PSE, Bancolombia o DaviPlata, o con tu Saldo Domix. Los domicilios también se pueden pagar en efectivo.',
  ],
  [
    '¿Dónde entregan?',
    'En la Isla y el Continente, en Buenaventura, y en Cali. Entre las dos ciudades viajamos con placa blanca, ida y regreso.',
  ],
  [
    '¿Qué pasa si algo sale mal?',
    'Abres un caso en Soporte, con fotos o notas de voz, y ves cómo avanza hasta que queda resuelto.',
  ],
];

const MARCAS = [
  { n: 1, t: '1' },
  { n: 20, t: '20' },
  { n: 40, t: '40' },
  { n: 60, t: '60' },
];

const ir = (ruta: string) => appUrl('cliente', ruta);

/** Lleva cualquier código a la app: DX- es un puesto a Cali, el resto son envíos. */
function irAlCodigo(codigo: string) {
  const c = codigo.trim();
  if (!c) return;
  window.location.href = ir(
    /^DX-/i.test(c)
      ? `/cali/ticket?codigo=${encodeURIComponent(c.toUpperCase())}`
      : `/seguimiento/${encodeURIComponent(c.toLowerCase())}`,
  );
}

export function Landing() {
  const [claro, setClaro] = useState(() => document.documentElement.dataset.tema === 'claro');
  const [codigo, setCodigo] = useState('');
  const [modo, setModo] = useState<'envios' | 'bodega'>('envios');
  const [envios, setEnvios] = useState(12);
  const [unidades, setUnidades] = useState(100);
  const { unidad, total } = cotizarMasiva(envios);
  const bodega = cotizarAlmacenamientoB2B({
    unidadesAlmacenadas: unidades,
    tarifaUnidadMes: 1000,
    despachosEstimados: 0,
    tarifaDomicilioUnitario: 6000,
  });
  const whatsapp = (section: string) => () =>
    trackWhatsAppClick({ href: WA, label: 'WhatsApp negocios', section });
  const cambiarTema = () => {
    const t = claro ? 'negro' : 'claro';
    document.documentElement.dataset.tema = t;
    localStorage.setItem('domix_tema_negocios', t);
    setClaro(!claro);
  };
  const rastrear = (e: FormEvent) => {
    e.preventDefault();
    trackDomixEvent({ eventName: 'Search', metadata: { section: 'negocios_rastreo' } });
    irAlCodigo(codigo);
  };

  return (
    <div className={s.web} id="inicio">
      <header className={s.cabeza}>
        <a href="#inicio" aria-label="Domix para negocios">
          <img src={img_d1b9d809} alt="Domix" className={s.logo} />
        </a>
        <nav aria-label="Secciones">
          <a href="#negocios">Servicios</a>
          <a href="#precios">Precios</a>
          <a href="#cali">Cali</a>
          <a href="#trabaja">Trabaja con Domix</a>
        </nav>
        <button
          type="button"
          onClick={cambiarTema}
          aria-label={claro ? 'Ver en oscuro' : 'Ver en claro'}
        >
          {claro ? <Moon size={18} /> : <Sun size={18} />}
        </button>
        <a href={ir('/masiva')} className={s.principal} data-track-event="InitiateCheckout">
          Programar envíos
        </a>
      </header>

      <div role="main">
        <section className={s.hero}>
          <img
            src="/fotos/equipo.webp"
            alt="Equipo de Domix cargando pedidos"
            fetchPriority="high"
          />
          <div>
            <h1>
              Tú vendes.
              <br />
              Domix entrega.
            </h1>
            <p>Entregas, bodega y viajes entre Buenaventura y Cali, sin montar tu propia flota.</p>
            <div className={s.botones}>
              <a href={ir('/masiva')} className={s.principal} data-track-event="InitiateCheckout">
                Programar envíos <ArrowRight size={18} aria-hidden="true" />
              </a>
              <form onSubmit={rastrear}>
                <input
                  value={codigo}
                  onChange={(e) => setCodigo(e.target.value)}
                  placeholder="Rastrear un código"
                  aria-label="Código de tu envío o viaje"
                  autoCapitalize="none"
                  autoComplete="off"
                />
                <button type="submit" aria-label="Rastrear">
                  <ArrowRight size={18} aria-hidden="true" />
                </button>
              </form>
            </div>
          </div>
        </section>

        <section id="negocios" className={s.seccion}>
          <h2>Para cada tipo de negocio</h2>
          <div className={s.negocios}>
            {NEGOCIOS.map((n) => (
              <a
                key={n.titulo}
                href={ir(n.ruta)}
                data-track-event="ViewContent"
                data-track-label={n.titulo}
              >
                <img
                  src={`/fotos/${n.foto}.webp`}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  style={{ objectPosition: n.foco }}
                />
                <span>
                  <b>{n.titulo}</b>
                  <small>{n.texto}</small>
                  <em>{n.dato}</em>
                </span>
                <i>
                  <ArrowUpRight size={19} aria-hidden="true" />
                </i>
              </a>
            ))}
          </div>
        </section>

        <section id="precios" className={`${s.seccion} ${s.precios}`}>
          <div>
            <h2>Mientras más envías, menos pagas</h2>
            <p>Mueve la barra y mira tu precio. Sin mínimos ni contratos.</p>
            <LogosPago ancho={46} />
          </div>
          <div className={s.calculadora}>
            <div role="group" aria-label="Qué quieres calcular" className={s.modo}>
              <button
                type="button"
                aria-pressed={modo === 'envios'}
                onClick={() => setModo('envios')}
              >
                Entregas
              </button>
              <button
                type="button"
                aria-pressed={modo === 'bodega'}
                onClick={() => setModo('bodega')}
              >
                Bodega
              </button>
            </div>
            {modo === 'envios' ? (
              <>
                <label>
                  <span>
                    Entregas en una ruta <b>{envios}</b>
                  </span>
                  <input
                    type="range"
                    min={1}
                    max={60}
                    value={envios}
                    style={{ '--va': `${((envios - 1) / 59) * 100}%` } as React.CSSProperties}
                    onChange={(e) => setEnvios(Number(e.target.value))}
                  />
                </label>
                <div className={s.marcas} aria-hidden="true">
                  {MARCAS.map((m) => (
                    <span key={m.n}>{m.t}</span>
                  ))}
                </div>
                <div className={s.total}>
                  <strong>{cop(unidad)}</strong>
                  <span>
                    cada una
                    <br />
                    {cop(total)} en total
                  </span>
                </div>
                <a href={ir('/masiva')} className={s.principal} data-track-event="InitiateCheckout">
                  Programar {envios === 1 ? 'una entrega' : `${envios} entregas`}
                </a>
              </>
            ) : (
              <>
                <label>
                  <span>
                    Unidades guardadas <b>{unidades}</b>
                  </span>
                  <input
                    type="range"
                    min={50}
                    max={1000}
                    step={50}
                    value={unidades}
                    style={{ '--va': `${((unidades - 50) / 950) * 100}%` } as React.CSSProperties}
                    onChange={(e) => setUnidades(Number(e.target.value))}
                  />
                </label>
                <div className={s.marcas} aria-hidden="true">
                  <span>50</span>
                  <span>500</span>
                  <span>1.000</span>
                </div>
                <div className={s.total}>
                  <strong>{cop(bodega.costoBodegajeMes)}</strong>
                  <span>
                    al mes
                    <br />
                    Con acta y foto de ingreso
                  </span>
                </div>
                <a href={ir('/logistica')} className={s.principal}>
                  Guardar mi inventario
                </a>
              </>
            )}
          </div>
        </section>

        <section className={`${s.seccion} ${s.vivo}`}>
          <div>
            <h2>Tu cliente lo ve llegar</h2>
            <ol>
              {PASOS.map(([t, x]) => (
                <li key={t}>
                  <b>{t}</b>
                  <span>{x}</span>
                </li>
              ))}
            </ol>
          </div>
          <div className={s.telefonos}>
            {['seguimiento', 'orden'].map((f) => (
              <img
                key={f}
                src={`/app/${f}.webp`}
                width="780"
                height="1688"
                alt={
                  f === 'orden'
                    ? 'Resumen de una orden en la app, con datos de ejemplo'
                    : 'Seguimiento en vivo en la app, con datos de ejemplo'
                }
                loading="lazy"
                decoding="async"
              />
            ))}
          </div>
        </section>

        <section id="cali" className={`${s.seccion} ${s.cali}`}>
          <img src="/fotos/carretera.webp" alt="" loading="lazy" decoding="async" />
          <div>
            <h2>Buenaventura y Cali, todos los días</h2>
            <p>Salidas cada 35 minutos en carros placa blanca.</p>
            <div className={s.tarifas}>
              <a href={ir('/cali')}>
                <span>Tu puesto</span>
                <b>{cop(cali.precio)}</b>
                <small>Apartas con {cop(cali.abono30)}</small>
              </a>
              <a href={ir('/cali/encomienda')}>
                <span>Tu paquete</span>
                <b>{cop(DEFAULT_TARIFA_ENCOMIENDA_CALI.baseMinima)}</b>
                <small>Desde, por medidas y peso</small>
              </a>
            </div>
          </div>
        </section>

        <section id="trabaja" className={s.seccion}>
          <h2>Gana con tu moto o tu carro</h2>
          <div className={s.trabaja}>
            {[
              ['domi-moto', '60%', 'de cada servicio es tuyo', 'Reparto en moto', '55% 26%'],
              ['van', '90%', 'de cada pasajero es tuyo', 'Conduzco placa blanca', '50% 60%'],
            ].map(([f, n, t, b, foco]) => (
              <a key={f} href={appUrl('operadores', '/registro')} data-track-event="Lead">
                <img
                  src={`/fotos/${f}.webp`}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  style={{ objectPosition: foco }}
                />
                <span>
                  <strong>{n}</strong>
                  <small>{t}</small>
                </span>
                <em>
                  {b} <ArrowRight size={17} aria-hidden="true" />
                </em>
              </a>
            ))}
          </div>
        </section>

        <section className={`${s.seccion} ${s.preguntas}`}>
          <h2>Antes de empezar</h2>
          <div>
            {PREGUNTAS.map(([p, r]) => (
              <details key={p}>
                <summary>
                  {p} <Plus size={20} aria-hidden="true" />
                </summary>
                <p>{r}</p>
              </details>
            ))}
          </div>
        </section>

        <section className={`${s.seccion} ${s.cierre}`}>
          <h2>Tu próxima venta ya tiene quién la lleve</h2>
          <div className={s.botones}>
            <a href={ir('/masiva')} className={s.principal} data-track-event="InitiateCheckout">
              Programar envíos <ArrowRight size={18} aria-hidden="true" />
            </a>
            <a href={WA} target="_blank" rel="noreferrer" onClick={whatsapp('cierre')}>
              <MessageCircle size={18} aria-hidden="true" /> Hablar con un asesor
            </a>
          </div>
        </section>
      </div>
      <Pie />
      <nav className={s.barra} aria-label="Menú">
        <a href="#inicio" aria-label="Inicio">
          <House size={21} strokeWidth={1.8} />
        </a>
        <a href="#precios" aria-label="Precios">
          <Calculator size={21} strokeWidth={1.8} />
        </a>
        <a
          href={WA}
          target="_blank"
          rel="noreferrer"
          aria-label="WhatsApp"
          onClick={whatsapp('barra')}
        >
          <MessageCircle size={21} strokeWidth={1.8} />
        </a>
        <a href={ir('/masiva')} className={s.principal} data-track-event="InitiateCheckout">
          Programar <Boxes size={17} aria-hidden="true" />
        </a>
      </nav>
    </div>
  );
}
