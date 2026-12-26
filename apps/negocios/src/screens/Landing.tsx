import { PREGUNTAS } from '../preguntas';
import { Carrusel } from '../Carrusel';
import {
  copFormatter,
  cotizarAlmacenamientoB2B,
  DEFAULT_PER_SERVICE,
  DEFAULT_TARIFA_ENCOMIENDA_CALI,
  cotizarMasiva,
} from '@domix/core';
import { ico_distribucion, ico_domicilios, ico_mandados, ico_viajes } from '@domix/assets';
import { appUrl } from '@domix/core/links';
import { trackDomixEvent, VideoAmbiente } from '@domix/ui';
import { IconoVivo } from '@domix/ui/icono-vivo';
import { LogosPago } from '@domix/ui/medios';
import { BannerTrabaja, BotonWhatsApp, FotoHd, Triptico, type Toma } from '@domix/ui/sitio';
import { ArrowRight, Boxes, Building2, Calculator } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import s from './Landing.module.css';
import { deTema } from '@domix/core/blog';
import { BlogDe, Caminos, Opiniones, Preguntas, Tecnologia } from '../secciones';
import { Barra, BotonAsesor, ir, llamado, Pie, SITIO, Tope, usePuestoCali } from '../lib';

const cop = copFormatter;

/** Hasta el 6 de enero la portada es navideña; después vuelve sola a la normal. */
const hoy = new Date();
const navidad = hoy.getMonth() === 11 || (hoy.getMonth() === 0 && hoy.getDate() <= 6);
const PORTADA: Toma[] = [
  { foto: '/fotos/equipo', foco: '50% 38%' },
  navidad
    ? { foto: '/video/navidad', video: '/video/navidad.mp4', foco: '50% 40%' }
    : { foto: '/fotos/entrega-puerta', foco: '50% 24%' },
  { foto: '/fotos/reparto', foco: '50% 20%' },
];

const SERVICIOS = [
  {
    nombre: 'Domicilios',
    precio: `Desde ${cop(DEFAULT_PER_SERVICE.domicilio.baseFare)}`,
    img: ico_domicilios,
    ruta: '/pedir?tipo=domicilio',
  },
  {
    nombre: 'Mandados',
    precio: `Base ${cop(DEFAULT_PER_SERVICE.mandado.baseFare)}`,
    img: ico_mandados,
    vivo: 'mandados',
    ruta: '/pedir?tipo=mandado',
  },
  { nombre: 'Viajes a Cali', precio: '', img: ico_viajes, ruta: '/cali' },
  {
    nombre: 'Distribución',
    precio: 'Desde $4.000',
    img: ico_distribucion,
    vivo: 'distribucion',
    ruta: '/masiva',
  },
] as const;

const NEGOCIOS = [
  {
    foto: 'farmacia',
    foco: '50% 30%',
    titulo: 'Tiendas y restaurantes',
    pieza: 'caja',
    accion: 'Pedir un domicilio',
    texto: 'Tu cliente sigue la entrega en vivo.',
    dato: `Desde ${cop(DEFAULT_PER_SERVICE.domicilio.baseFare)}`,
    ruta: '/pedir?tipo=domicilio',
  },
  {
    foto: 'bodega',
    foco: '50% 40%',
    titulo: 'Tiendas virtuales',
    pieza: 'carretilla',
    accion: 'Guardar inventario',
    texto: 'Guardamos tu inventario y despachamos.',
    dato: '$1.000 por unidad al mes',
    ruta: '/logistica',
  },
  {
    foto: 'encomienda',
    foco: '78% 30%',
    titulo: 'Envíos a Cali',
    pieza: 'camion',
    accion: 'Enviar a Cali',
    texto: 'Cajas y repuestos, con rastreo.',
    dato: `Desde ${cop(DEFAULT_TARIFA_ENCOMIENDA_CALI.baseMinima)}`,
    ruta: '/cali/encomienda',
  },
  {
    foto: 'tienda',
    foco: '50% 30%',
    titulo: 'Oficinas',
    pieza: 'lista',
    accion: 'Pedir un mandado',
    texto: 'Documentos, compras y filas.',
    dato: `Base ${cop(DEFAULT_PER_SERVICE.mandado.baseFare)}`,
    ruta: '/pedir?tipo=mandado',
  },
];

const PASOS = [
  ['Subes las entregas', 'Una por una o hasta 60 en la misma ruta.'],
  ['Pagas en línea', 'Ves el total antes de confirmar.'],
  ['Tu cliente la sigue', 'Mapa en vivo, y se entrega con PIN.'],
];

const PORTADA_BLOG = (['clientes', 'empresas', 'repartidores'] as const).map((t) => deTema(t)[0]!);

const MARCAS = [
  { n: 1, t: '1' },
  { n: 20, t: '20' },
  { n: 40, t: '40' },
  { n: 60, t: '60' },
];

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
  const cali = usePuestoCali();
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
  const rastrear = (e: FormEvent) => {
    e.preventDefault();
    trackDomixEvent({ eventName: 'Search', metadata: { section: 'negocios_rastreo' } });
    irAlCodigo(codigo);
  };

  return (
    <div className={s.web} id="inicio">
      <Tope />

      <div role="main">
        <section className={s.hero}>
          <Triptico tomas={PORTADA} primera />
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

        <section
          className={`${s.seccion} ${s.servicios}`}
          aria-label="Servicios"
          {...llamado('Pedir ahora', ir('/servicios'))}
        >
          {SERVICIOS.map((x) => (
            <a key={x.nombre} href={ir(x.ruta)} data-onda>
              <span>
                {'vivo' in x ? <IconoVivo cual={x.vivo} img={x.img} /> : <img src={x.img} alt="" />}
              </span>
              <b>{x.nombre}</b>
              <small>{x.precio || cop(cali.precio)}</small>
            </a>
          ))}
        </section>

        <Caminos titulo="Elige tu camino" />

        <section
          id="negocios"
          className={s.seccion}
          {...llamado('Crear mi cuenta', appUrl('operadores', '/registro/empresa'))}
        >
          <h2>Para cada tipo de negocio</h2>
          <Carrusel nombre="Para cada tipo de negocio" cuadricula={4} alto>
            {NEGOCIOS.map((n) => (
              <a
                key={n.titulo}
                className={s.tipo}
                data-onda
                href={ir(n.ruta)}
                data-track-event="ViewContent"
                data-track-label={n.titulo}
                data-accion={n.accion}
              >
                <FotoHd
                  foto={`/fotos/${n.foto}`}
                  foco={n.foco}
                  ancho="(min-width: 860px) 300px, 90vw"
                />
                <span>
                  <b>{n.titulo}</b>
                  <small>{n.texto}</small>
                  <em>{n.dato}</em>
                </span>
                <img
                  className={s.flota}
                  src={`/piezas/${n.pieza}.webp`}
                  alt=""
                  width="420"
                  height="420"
                  loading="lazy"
                />
              </a>
            ))}
          </Carrusel>
        </section>

        <section
          id="precios"
          className={`${s.seccion} ${s.precios}`}
          {...(modo === 'envios'
            ? llamado(
                envios === 1 ? 'Programar un envío' : `Programar ${envios} envíos`,
                ir('/masiva'),
              )
            : llamado('Guardar inventario', ir('/logistica')))}
        >
          <div>
            <div className={s.contenedor}>
              <VideoAmbiente src="/video/contenedor.mp4" foto="/video/contenedor.webp" />
            </div>
            <h2>Mientras más envías, menos pagas</h2>
            <p>Sin mínimos ni contratos.</p>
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

        <section
          className={`${s.seccion} ${s.vivo}`}
          {...llamado('Rastrear un envío', ir('/seguimiento'))}
        >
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

        <section
          id="cali"
          className={`${s.seccion} ${s.cali}`}
          {...llamado('Viajar a Cali', ir('/cali'))}
        >
          <Triptico
            tomas={[
              { foto: '/fotos/viajeros', foco: '50% 22%' },
              { foto: '/fotos/carretera', foco: '50% 42%' },
              { foto: '/fotos/pasajera', foco: '50% 22%' },
            ]}
          />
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

        <Tecnologia
          accion={llamado('Crear mi cuenta', appUrl('operadores', '/registro/empresa'))}
        />
        <Opiniones />
        <section
          id="trabaja"
          className={s.seccion}
          {...llamado('Ganar con Domix', '/repartidores')}
        >
          <BannerTrabaja href="/repartidores" carpeta="/fotos" />
        </section>
        <BlogDe lista={PORTADA_BLOG} />

        <Preguntas lista={PREGUNTAS} tono="clientes" />

        <section className={`${s.seccion} ${s.cierre}`}>
          <h2>Tu próxima venta ya tiene quién la lleve</h2>
          <div className={s.botones}>
            <a href={ir('/masiva')} className={s.principal} data-track-event="InitiateCheckout">
              Programar envíos <ArrowRight size={18} aria-hidden="true" />
            </a>
            <BotonAsesor
              mensaje={`Hola Domix, les escribo desde ${SITIO}. Quiero cotizar envíos para mi negocio.`}
            />
          </div>
        </section>
      </div>
      <Pie desde={SITIO} />
      <Barra
        enlaces={[
          { a: '#precios', n: 'Precios', I: Calculator },
          { a: '/empresas', n: 'Empresas', I: Building2 },
        ]}
        accion={{ texto: 'Programar envíos', href: ir('/masiva'), I: Boxes }}
      />
      <BotonWhatsApp desde={SITIO} />
    </div>
  );
}
