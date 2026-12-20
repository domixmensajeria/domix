import { BUENAVENTURA, COBERTURA_BOUNDS, TILE_URL } from '@domix/api';
import { MapaDomix } from '@domix/ui';
import { ArrowRight, MapPin, Search } from 'lucide-react';
import { Link } from 'react-router';
import { BarraFlotante } from '../lib/BarraFlotante';
import { PideAhora } from '../lib/PideAhora';
import { PedidoActivo } from '../lib/pedidoActivo';
import styles from './WebInicio.module.css';

const MAS = [
  {
    a: '/cali/encomienda',
    titulo: 'Encomiendas a Cali',
    texto: 'Cajas por medidas y peso, desde $26.000',
    foto: '/banners/banner-cali-corredor.jpg',
  },
  {
    a: '/logistica',
    titulo: 'Bodega y logística',
    texto: '3 niveles B2B · desde $1.000 por unidad',
    foto: '/banners/banner-bodega-b2b.jpg',
  },
  {
    a: '/pedidos',
    titulo: 'Sigue tu pedido',
    texto: 'Mapa en vivo, avisos y PIN de entrega',
    foto: '/banners/banner-domicilios.jpg',
  },
];

/** Inicio PRO en desktop, laptop y tablet: buscador rápido + 1 fila de iconos + mapa en vivo. */
export function WebInicio() {
  const nombre = (localStorage.getItem('domix_cliente_nombre') ?? '').split(' ')[0];
  return (
    <main className={styles.inicio}>
      <section className={styles.hero}>
        <div className={styles.izq}>
          <p className={styles.saludo}>
            {nombre ? `Hola, ${nombre}` : 'Hola'} · Buenaventura y Cali
          </p>
          <h1>¿Qué llevamos hoy?</h1>
          <Link to="/pedir?buscar=1" className={styles.buscar}>
            <Search size={19} aria-hidden="true" />
            <span>Escribe a dónde vamos o qué enviamos</span>
            <ArrowRight size={19} aria-hidden="true" />
          </Link>
          <PideAhora ancha />
          <div className={styles.ctas}>
            <Link to="/pedir?tipo=domicilio" className={styles.ctaPrimario}>
              Pedir un domicilio
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <Link to="/cali" className={styles.ctaSecundario}>
              Reservar viaje a Cali
            </Link>
          </div>
        </div>

        <div className={styles.mapaCard} aria-label="Mapa de cobertura Domix en Buenaventura">
          <MapaDomix
            tileUrl={TILE_URL}
            center={BUENAVENTURA}
            zoom={13}
            bounds={COBERTURA_BOUNDS}
          />
          <div className={styles.mapaBadge}>
            <MapPin size={14} aria-hidden="true" />
            <span>Cobertura en vivo · Buenaventura ⇄ Cali</span>
          </div>
        </div>
      </section>

      <PedidoActivo />

      <div className={styles.mas}>
        {MAS.map((m) => (
          <Link key={m.a} to={m.a}>
            <img src={m.foto} alt="" />
            <b>{m.titulo}</b>
            <span>{m.texto}</span>
          </Link>
        ))}
      </div>

      <BarraFlotante />
    </main>
  );
}
