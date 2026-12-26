import {
  copFormatter as cop,
  DEFAULT_PER_SERVICE,
  liquidacionPuestoCali,
  PRECIO_PUESTO_REFERENCIA,
} from '@domix/core';
import { appUrl } from '@domix/core/links';
import { BotonWhatsApp, Triptico, type Toma } from '@domix/ui/sitio';
import { ArrowRight, Bike, Calculator, CarFront, Newspaper } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { BlogDe, Caminos, Opiniones, Preguntas, Tecnologia } from '../secciones';
import { Barra, BotonAsesor, Pie, SITIO, Tope } from '../lib';
import s from './Landing.module.css';

const puesto = liquidacionPuestoCali(PRECIO_PUESTO_REFERENCIA);
const domicilio = DEFAULT_PER_SERVICE.domicilio.baseFare;

interface Oficio {
  boton: string;
  titulo: [string, string];
  texto: string;
  parte: string;
  parteDe: string;
  tomas: Toma[];
  registro: string;
  corto: string;
  calcula: { que: string; max: number; inicio: number; unidad: number; nota: string };
  pasos: Array<[string, string]>;
  app: [string, string];
  necesitas: string[];
  preguntas: Array<[string, string]>;
}

const OFICIOS: Record<'moto' | 'carro', Oficio> = {
  moto: {
    boton: 'Tengo moto',
    titulo: ['Tu moto.', 'Tus horas.'],
    texto: 'Domicilios y mandados en Buenaventura. Te conectas cuando quieras.',
    parte: '60%',
    parteDe: 'de cada servicio es tuyo',
    tomas: [
      { foto: '/fotos/domi-moto', foco: '50% 24%' },
      { foto: '/fotos/entrega-sol', foco: '50% 24%' },
      { foto: '/video/entrega', video: '/video/entrega.mp4', foco: '50% 40%' },
    ],
    registro: 'Registrar mi moto',
    corto: 'Registrarme',
    calcula: {
      que: 'Entregas al día',
      max: 25,
      inicio: 10,
      unidad: Math.round(domicilio * 0.6),
      nota: `Con domicilios de ${cop(domicilio)}, la tarifa más baja. Las rutas largas pagan más.`,
    },
    pasos: [
      ['Te conectas', 'Tocas un botón y ves los pedidos cercanos.'],
      ['Aceptas lo que te sirve', 'Ves cuánto ganas antes de decir que sí.'],
      ['Entregas con PIN', 'El dinero queda en tu saldo y lo retiras a tu cuenta.'],
    ],
    app: ['moto2', 'moto'],
    necesitas: ['Moto y celular con internet', 'Licencia de conducción', 'SOAT', 'Tecnomecánica'],
    preguntas: [
      ['¿Tengo horario?', 'No. Te conectas y te desconectas cuando quieras.'],
      [
        '¿Cuándo me pagan?',
        'Lo que ganas aparece en tu saldo. Pides el retiro a Nequi, DaviPlata o Bancolombia.',
      ],
      [
        '¿Cuánto tarda el registro?',
        'Crear la cuenta toma un minuto. Empiezas a recibir pedidos cuando aprobamos tus documentos.',
      ],
    ],
  },
  carro: {
    boton: 'Tengo placa blanca',
    titulo: ['Tu carro.', 'Lleno a Cali.'],
    texto: 'Tomas un turno y los pasajeros compran su puesto. También llevas paquetes.',
    parte: '90%',
    parteDe: 'de cada puesto es tuyo',
    tomas: [
      { foto: '/fotos/viajeros', foco: '50% 22%' },
      { foto: '/video/via', video: '/video/via.mp4', foco: '50% 50%' },
      { foto: '/fotos/equipaje', foco: '50% 16%' },
    ],
    registro: 'Registrar mi carro',
    corto: 'Registrarme',
    calcula: {
      que: 'Puestos vendidos',
      max: 8,
      inicio: 4,
      unidad: puesto.conductorNeto,
      nota: `Con puestos de ${cop(puesto.precio)}. Cerca de la salida suben de precio y ganas más.`,
    },
    pasos: [
      ['Tomas un turno', 'Hay salidas cada 35 minutos, hoy y mañana.'],
      ['Escaneas el pase', 'Cada pasajero sube con su código QR.'],
      ['Cobras al subir', 'El 70% te lo pagan en el carro. El resto te llega en 24 a 48 horas.'],
    ],
    app: ['placa2', 'placa'],
    necesitas: ['Vehículo de placa blanca', 'Licencia de conducción', 'SOAT', 'Tecnomecánica'],
    preguntas: [
      ['¿Y si no se llena?', 'Tú decides cuándo salir, y puedes completar con paquetes.'],
      [
        '¿Solo hago viajes?',
        'No. También puedes tomar mandados en la ciudad y paquetes entre Buenaventura y Cali.',
      ],
      [
        '¿Cuándo me pagan?',
        'El 70% te lo paga el pasajero al subir. Domix te envía el resto entre 24 y 48 horas después.',
      ],
    ],
  },
};

const RUTA = { moto: '/repartidores', carro: '/conductores' } as const;
export const Repartidores = () => <Trabaja key="moto" tipo="moto" />;
export const Conductores = () => <Trabaja key="carro" tipo="carro" />;

/** Una página por vehículo, con el mismo esqueleto. */
function Trabaja({ tipo }: { tipo: 'moto' | 'carro' }) {
  const o = OFICIOS[tipo];
  const [cantidad, setCantidad] = useState<Record<string, number>>({});
  const n = cantidad[tipo] ?? o.calcula.inicio;
  const registro = appUrl(
    'operadores',
    `/registro?tipo=${tipo === 'moto' ? 'moto' : 'placa_blanca'}`,
  );
  return (
    <div className={s.web} id="inicio">
      <Tope />
      <div role="main">
        <section className={s.hero}>
          <Triptico key={tipo} tomas={o.tomas} primera />
          <div>
            <div className={s.vehiculo} role="group" aria-label="Con qué trabajas">
              {(['moto', 'carro'] as const).map((k) => (
                <Link key={k} to={RUTA[k]} aria-current={k === tipo ? 'page' : undefined}>
                  {k === 'moto' ? <Bike size={19} /> : <CarFront size={19} />} {OFICIOS[k].boton}
                </Link>
              ))}
            </div>
            <h1 key={tipo}>
              {o.titulo[0]}
              <br />
              {o.titulo[1]}
            </h1>
            <p>{o.texto}</p>
            <div className={s.botones}>
              <a href={registro} className={s.principal} data-track-event="Lead">
                {o.registro} <ArrowRight size={18} aria-hidden="true" />
              </a>
              <span className={s.parte}>
                <strong>{o.parte}</strong> {o.parteDe}
              </span>
            </div>
          </div>
        </section>

        <section id="gana" className={`${s.seccion} ${s.precios}`}>
          <div>
            <h2>Haz tus cuentas</h2>
            <p>{o.calcula.nota}</p>
          </div>
          <div className={s.calculadora}>
            <label>
              <span>
                {o.calcula.que} <b>{n}</b>
              </span>
              <input
                type="range"
                min={1}
                max={o.calcula.max}
                value={n}
                style={
                  { '--va': `${((n - 1) / (o.calcula.max - 1)) * 100}%` } as React.CSSProperties
                }
                onChange={(e) => setCantidad({ ...cantidad, [tipo]: Number(e.target.value) })}
              />
            </label>
            <div className={s.total}>
              <strong>{cop(n * o.calcula.unidad)}</strong>
              <span>
                para ti
                <br />
                {cop(o.calcula.unidad)} por {tipo === 'moto' ? 'entrega' : 'puesto'}
              </span>
            </div>
            <a href={registro} className={s.principal} data-track-event="Lead">
              {o.registro}
            </a>
          </div>
        </section>

        <section className={`${s.seccion} ${s.vivo}`}>
          <div>
            <h2>Todo desde tu celular</h2>
            <ol>
              {o.pasos.map(([t, x]) => (
                <li key={t}>
                  <b>{t}</b>
                  <span>{x}</span>
                </li>
              ))}
            </ol>
          </div>
          <div className={s.telefonos}>
            {o.app.map((f) => (
              <img
                key={f}
                src={`/app/${f}.webp`}
                width="780"
                height="1688"
                alt="Pantalla de la app de conductores, con datos de ejemplo"
                loading="lazy"
                decoding="async"
              />
            ))}
          </div>
        </section>

        <section className={`${s.seccion} ${s.necesitas}`}>
          <h2>Lo que necesitas</h2>
          <ul>
            {o.necesitas.map((x, i) => (
              <li key={x}>
                <i aria-hidden="true">{i + 1}</i> {x}
              </li>
            ))}
          </ul>
        </section>

        <Tecnologia
          texto={
            tipo === 'moto'
              ? 'Tú pones la moto y las ganas. Domix pone los clientes, la app, los pagos y el respaldo.'
              : 'Tú pones el carro y la experiencia. Domix pone los pasajeros, la app, los pagos y el respaldo.'
          }
        />
        <Opiniones />
        <BlogDe tema={tipo === 'moto' ? 'repartidores' : 'conductores'} />
        <Preguntas lista={o.preguntas} />
        <Caminos titulo="¿Buscabas otra cosa?" menos={RUTA[tipo]} />
        <section className={`${s.seccion} ${s.cierre}`}>
          <h2>Empieza en un minuto</h2>
          <div className={s.botones}>
            <a href={registro} className={s.principal} data-track-event="Lead">
              {o.registro} <ArrowRight size={18} aria-hidden="true" />
            </a>
            <BotonAsesor
              mensaje={`Hola Domix, les escribo desde ${SITIO}${RUTA[tipo]}. Quiero trabajar con mi ${tipo === 'moto' ? 'moto' : 'carro placa blanca'}.`}
            />
          </div>
        </section>
      </div>
      <Pie desde={`${SITIO}${RUTA[tipo]}`} />
      <Barra
        enlaces={[
          { a: '#gana', n: 'Cuánto gano', I: Calculator },
          {
            a: `/blog?tema=${tipo === 'moto' ? 'repartidores' : 'conductores'}`,
            n: 'Blog',
            I: Newspaper,
          },
        ]}
        accion={{ texto: o.registro, href: registro, I: tipo === 'moto' ? Bike : CarFront }}
      />
      <BotonWhatsApp
        desde={`${SITIO}${RUTA[tipo]}, ${tipo === 'moto' ? 'tengo moto' : 'tengo carro placa blanca'}`}
      />
    </div>
  );
}
