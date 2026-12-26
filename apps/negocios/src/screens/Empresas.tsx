import { copFormatter as cop, cotizarAlmacenamientoB2B } from '@domix/core';
import { appUrl } from '@domix/core/links';
import { VideoAmbiente } from '@domix/ui';
import { LogosPago } from '@domix/ui/medios';
import { BotonWhatsApp, FotoHd, Triptico } from '@domix/ui/sitio';
import {
  ArrowRight,
  Barcode,
  Building2,
  Calculator,
  Check,
  FileText,
  KeyRound,
  Newspaper,
  PackageOpen,
  RefreshCw,
} from 'lucide-react';
import { useState } from 'react';
import { Barra, BotonAsesor, Pie, SITIO, Tope } from '../lib';
import { BlogDe, Caminos, Opiniones, Preguntas, Tecnologia } from '../secciones';
import s from './Landing.module.css';

const registro = (nicho?: string) =>
  appUrl('operadores', `/registro/empresa${nicho ? `?nicho=${nicho}` : ''}`);

const NICHOS = [
  {
    id: 'moda',
    n: 'Moda',
    foto: 'tienda',
    foco: '50% 20%',
    t: 'Tallas y colores, sin enredos',
    li: [
      'Cada referencia con sus unidades',
      'Bolsa sellada, liviana y barata',
      'Cambios por el mismo repartidor',
    ],
  },
  {
    id: 'salud',
    n: 'Salud y belleza',
    foto: 'farmacia',
    foco: '50% 20%',
    t: 'Llega completo y a tiempo',
    li: [
      'Aviso cuando algo se está acabando',
      'Caja frágil con doble protección',
      'Entrega con PIN en la mano correcta',
    ],
  },
  {
    id: 'alimentos',
    n: 'Alimentos',
    foto: 'mercado',
    foco: '50% 20%',
    t: 'Del mercado a la mesa',
    li: ['Domicilios en Buenaventura', 'Rutas de hasta 60 entregas', 'Tu cliente ve por dónde va'],
  },
  {
    id: 'importador',
    n: 'Importación',
    foto: 'puerto',
    foco: '50% 45%',
    t: 'Del puerto a tu cliente',
    li: [
      'Cajas numeradas con código de barras',
      'Conteo al recibir en bodega',
      'Salidas diarias a Cali',
    ],
  },
  {
    id: 'tecnologia',
    n: 'Tecnología y repuestos',
    foto: 'empaque',
    foco: '50% 16%',
    t: 'Cada pieza, con su referencia',
    li: [
      'Busca por nombre o SKU',
      'Medidas y peso de cada producto',
      'Factura guardada en cada envío',
    ],
  },
] as const;

const PASOS = [
  {
    I: PackageOpen,
    t: 'Empacas',
    x: 'Dices qué vas a enviar y el sistema arma las cajas por ti: cuántas, de qué tamaño y qué va en cada una.',
  },
  {
    I: Barcode,
    t: 'Etiquetas',
    x: 'Imprimes una etiqueta por caja, con su código QR y de barras. La pegas y listo.',
  },
  {
    I: Building2,
    t: 'Recibimos',
    x: 'Contamos cada unidad en la bodega. Si algo no cuadra, lo ves de inmediato.',
  },
  {
    I: RefreshCw,
    t: 'Despachamos',
    x: 'Vendes, tocas «Crear envío» y nosotros empacamos y entregamos.',
  },
] as const;

const PREGUNTAS = [
  ['¿Hay un mínimo?', 'No. Puedes empezar con una sola caja y despachar desde una venta.'],
  [
    '¿Cuánto cuesta?',
    'Guardar cuesta desde $1.000 por unidad al mes, y cada envío desde $6.000. Si envías mucho, acordamos una tarifa.',
  ],
  [
    '¿Domix hace mi factura electrónica?',
    'No. Tú facturas ante la DIAN con el programa que ya usas. Domix guarda el número y el CUFE en cada envío, y tu programa puede enviarlos solo.',
  ],
  [
    '¿Puedo conectar mi tienda en línea?',
    'Sí, con nuestra API. Creas una llave en tu panel y quien maneja tu tienda la conecta. Hay ejemplos listos para copiar.',
  ],
  [
    '¿Dónde están las bodegas?',
    'En Buenaventura y en Cali. Escoges a cuál llegan tus cajas, y podemos recogerlas.',
  ],
] as const;

/** Página para empresas: bodega, empaque, envíos y conexión con su software. */
export function Empresas() {
  const [cual, setCual] = useState(0);
  const [guarda, setGuarda] = useState(200);
  const [envia, setEnvia] = useState(40);
  const n = NICHOS[cual]!;
  const q = cotizarAlmacenamientoB2B({
    unidadesAlmacenadas: guarda,
    tarifaUnidadMes: 1000,
    despachosEstimados: envia,
    tarifaDomicilioUnitario: 6000,
  });
  const barra = (v: number, max: number) =>
    ({ '--va': `${(v / max) * 100}%` }) as React.CSSProperties;
  return (
    <div className={s.web} id="inicio">
      <Tope />
      <div role="main">
        <section className={s.hero}>
          <Triptico
            tomas={[
              { foto: '/fotos/bodega', foco: '50% 12%' },
              { foto: '/fotos/empaque', foco: '50% 16%' },
              { foto: '/fotos/equipo', foco: '50% 40%' },
            ]}
            primera
          />
          <div>
            <h1>
              Tu bodega.
              <br />
              Sin arriendo.
            </h1>
            <p>Guardamos, empacamos y entregamos lo que vendes en Buenaventura y Cali.</p>
            <div className={s.botones}>
              <a href={registro()} className={s.principal} data-track-event="Lead">
                Crear mi cuenta <ArrowRight size={18} aria-hidden="true" />
              </a>
              <BotonAsesor
                mensaje={`Hola Domix, les escribo desde ${SITIO}/empresas. Quiero bodega y envíos para mi empresa.`}
              />
            </div>
          </div>
        </section>

        <section className={s.seccion}>
          <h2>¿Qué vende tu empresa?</h2>
          <div className={s.fichas} role="group" aria-label="Tu nicho">
            {NICHOS.map((x, i) => (
              <button key={x.id} type="button" aria-pressed={i === cual} onClick={() => setCual(i)}>
                {x.n}
              </button>
            ))}
          </div>
          <div className={s.nicho} key={n.id}>
            <span>
              <FotoHd
                foto={`/fotos/${n.foto}`}
                foco={n.foco}
                ancho="(min-width: 860px) 600px, 100vw"
              />
            </span>
            <div>
              <h3>{n.t}</h3>
              <ul>
                {n.li.map((x) => (
                  <li key={x}>
                    <Check size={20} aria-hidden="true" /> {x}
                  </li>
                ))}
              </ul>
              <a href={registro(n.id)} className={s.principal} data-track-event="Lead">
                Empezar con {n.n.toLowerCase()}
              </a>
            </div>
          </div>
        </section>

        <section className={`${s.seccion} ${s.proceso}`}>
          <div>
            <h2>De tu mano a la de tu cliente</h2>
            <ol>
              {PASOS.map(({ I, t, x }) => (
                <li key={t}>
                  <I size={24} strokeWidth={1.7} aria-hidden="true" />
                  <span>
                    <b>{t}</b>
                    <small>{x}</small>
                  </span>
                </li>
              ))}
            </ol>
          </div>
          <div className={s.video}>
            <VideoAmbiente src="/video/contenedor.mp4" foto="/video/contenedor.webp" />
          </div>
        </section>

        <section className={`${s.seccion} ${s.vivo}`}>
          <div>
            <h2>Todo tu negocio en una pantalla</h2>
            <ol>
              <li>
                <b>Inventario al día</b>
                <span>Baja solo con cada venta y te avisa antes de agotarse.</span>
              </li>
              <li>
                <b>Cada envío, con su estado</b>
                <span>Por empacar, empacado, en camino y entregado.</span>
              </li>
              <li>
                <b>Tu gasto del mes, claro</b>
                <span>Lo ves todos los días, no solo al final.</span>
              </li>
            </ol>
          </div>
          <div className={s.telefonos}>
            {['empresa1', 'empresa2'].map((f) => (
              <img
                key={f}
                src={`/app/${f}.webp`}
                width="780"
                height="1688"
                alt="Pantalla del panel de empresas, con datos de ejemplo"
                loading="lazy"
                decoding="async"
              />
            ))}
          </div>
        </section>

        <section className={`${s.seccion} ${s.conexion}`}>
          <div>
            <h2>Conecta el software que ya usas</h2>
            <p>
              Tu tienda en línea, tu inventario o tu programa de facturación electrónica crean los
              envíos por ti.
            </p>
            <ul>
              <li>
                <KeyRound size={22} aria-hidden="true" /> Una llave por programa, y la borras cuando
                quieras
              </li>
              <li>
                <FileText size={22} aria-hidden="true" /> El número y el CUFE de la DIAN, guardados
                en cada envío
              </li>
              <li>
                <RefreshCw size={22} aria-hidden="true" /> El mismo inventario en tu tienda y en la
                bodega
              </li>
            </ul>
          </div>
          <pre translate="no" aria-label="Ejemplo de conexión">
            {`POST /empresas/v1/envios

{
  "externo": "PEDIDO-1024",
  "destinatario": "Laura Riascos",
  "ciudad": "Buenaventura",
  "items": [
    { "sku": "CAM-1", "cantidad": 2 }
  ],
  "factura": {
    "numero": "FE-1024",
    "cufe": "8b1f…"
  }
}`}
          </pre>
        </section>

        <section id="precios" className={`${s.seccion} ${s.precios}`}>
          <div>
            <h2>Pagas lo que usas</h2>
            <p>Sin arriendo, sin contratos y sin mínimos.</p>
            <LogosPago ancho={46} />
          </div>
          <div className={s.calculadora}>
            <label>
              <span>
                Unidades guardadas <b>{guarda.toLocaleString('es-CO')}</b>
              </span>
              <input
                type="range"
                min={0}
                max={2000}
                step={50}
                value={guarda}
                style={barra(guarda, 2000)}
                onChange={(e) => setGuarda(Number(e.target.value))}
              />
            </label>
            <label>
              <span>
                Envíos al mes <b>{envia}</b>
              </span>
              <input
                type="range"
                min={0}
                max={400}
                step={5}
                value={envia}
                style={barra(envia, 400)}
                onChange={(e) => setEnvia(Number(e.target.value))}
              />
            </label>
            <div className={s.total}>
              <strong>{cop(q.totalEstimadoMes)}</strong>
              <span>
                al mes
                <br />
                Estimado, sin convenio
              </span>
            </div>
            <a href={registro()} className={s.principal} data-track-event="Lead">
              Crear mi cuenta
            </a>
          </div>
        </section>

        <Tecnologia texto="Clientes que piden, repartidores que entregan, bodega que guarda y un sistema que lo une todo. En una sola empresa, de Buenaventura." />
        <Opiniones />
        <BlogDe tema="empresas" />
        <Preguntas lista={PREGUNTAS} />
        <Caminos titulo="También puedes trabajar con nosotros" menos="/empresas" />
        <section className={`${s.seccion} ${s.cierre}`}>
          <h2>Tú vende. Del resto nos encargamos</h2>
          <div className={s.botones}>
            <a href={registro()} className={s.principal} data-track-event="Lead">
              Crear mi cuenta <ArrowRight size={18} aria-hidden="true" />
            </a>
            <BotonAsesor
              mensaje={`Hola Domix, les escribo desde ${SITIO}/empresas. Quiero una asesoría para mi empresa.`}
            />
          </div>
        </section>
      </div>
      <Pie desde={`${SITIO}/empresas`} />
      <Barra
        enlaces={[
          { a: '#precios', n: 'Precios', I: Calculator },
          { a: '/blog?tema=empresas', n: 'Blog', I: Newspaper },
        ]}
        accion={{ texto: 'Crear mi cuenta', href: registro(), I: Building2 }}
      />
      <BotonWhatsApp desde={`${SITIO}/empresas, tengo una empresa`} />
    </div>
  );
}
