import { appUrl } from '@domix/core/links';
import { img_49809b3d, img_c26a806b, img_f56f6ab7 } from '@domix/assets';
import styles from './Audiencias.module.css';

const PUBLICOS = [
  {
    etiqueta: 'Para negocios',
    titulo: 'Vende más sin montar tu propia flota',
    foto: '/fotos/tienda.webp',
    icono: img_f56f6ab7,
    puntos: [
      'Domicilios desde $6.000 y entrega masiva a $4.000 por punto',
      'Bodega desde $1.000 por unidad al mes, con acta y foto',
      'Tu cliente ve al repartidor en vivo y recibe avisos',
      'Encomiendas a Cali desde $26.000',
    ],
    accion: 'Programar mis entregas',
    href: appUrl('cliente', '/masiva'),
  },
  {
    etiqueta: 'Para ti',
    titulo: 'Pide, viaja y resuelve desde el celular',
    foto: '/fotos/en-casa.webp',
    icono: img_49809b3d,
    puntos: [
      'Domicilios y mandados con precio antes de confirmar',
      'Viajes a Cali eligiendo tu puesto, abonando el 30%',
      'Seguimiento en vivo y PIN de entrega',
      'Sin descargar nada: se abre en tu navegador',
    ],
    accion: 'Abrir la app',
    href: appUrl('cliente', '/'),
  },
  {
    etiqueta: 'Para repartidores y placas blancas',
    titulo: 'Gana con tu moto o tu carro',
    foto: '/fotos/carretera.webp',
    icono: img_c26a806b,
    puntos: [
      'Moto: te quedas con el 70% de cada servicio',
      'Placa blanca: $63.000 limpios por pasajero Buenaventura ⇄ Cali',
      'Lleva encomiendas en tus viajes de ida y de regreso',
      'Avisos de servicios nuevos y pagos cada 48 horas',
    ],
    accion: 'Quiero trabajar con Domix',
    href: appUrl('operadores', '/registro'),
  },
];

export function Audiencias() {
  return (
    <section id="para-quien" className={styles.seccion}>
      <h2>Un solo Domix, tres formas de ganar</h2>
      <p>Negocios que venden, personas que piden y conductores que generan ingresos.</p>
      <div className={styles.rejilla}>
        {PUBLICOS.map((p) => (
          <article key={p.etiqueta} className={styles.tarjeta}>
            <div className={styles.foto}>
              <img src={p.foto} alt="" loading="lazy" />
              <span>{p.etiqueta}</span>
              <img src={p.icono} alt="" loading="lazy" className={styles.icono} />
            </div>
            <h3>{p.titulo}</h3>
            <ul>
              {p.puntos.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
            <a href={p.href} data-track-event="ViewContent" data-track-label={p.etiqueta}>
              {p.accion}
            </a>
          </article>
        ))}
      </div>
    </section>
  );
}
