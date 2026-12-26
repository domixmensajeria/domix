import { ico_distribucion, ico_domicilios, ico_mandados, ico_viajes } from '@domix/assets';
import { BUENAVENTURA, COBERTURA_BOUNDS, TILE_URL } from '@domix/api';
import { MapaDomix } from '@domix/ui';
import { ArrowDownUp, ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { BarraFlotante } from '../lib/BarraFlotante';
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
    foto: '/banners/banner-bodega-b2b.webp',
  },
  {
    a: '/pedidos',
    titulo: 'Sigue tu pedido',
    texto: 'Mapa en vivo y PIN de entrega',
    foto: '/banners/banner-domicilios.webp',
  },
];

/** Inicio PRO en desktop, laptop y tablet: mapa grande a la izquierda + cotizador y servicios a la derecha. */
export function WebInicio() {
  const navigate = useNavigate();
  const [activo, setActivo] = useState<(typeof SERVICIOS)[number]['id']>('domicilio');
  const [recoger, setRecoger] = useState('');
  const [entregar, setEntregar] = useState('');
  const actual = SERVICIOS.find((s) => s.id === activo) ?? SERVICIOS[0];

  const intercambiar = () => {
    const tmp = recoger;
    setRecoger(entregar);
    setEntregar(tmp);
  };

  const continuar = () => {
    const [base = actual.ruta, query = ''] = actual.ruta.split('?');
    const qs = new URLSearchParams(query);
    if (actual.id === 'domicilio' || actual.id === 'mandado') {
      if (recoger.trim()) qs.set('from', recoger.trim());
      if (entregar.trim()) qs.set('to', entregar.trim());
    }
    const q = qs.toString();
    navigate(q ? `${base}?${q}` : base);
  };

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

          <div className={styles.rutasCard}>
            <div className={styles.rutasLineas} aria-hidden="true">
              <i className={styles.puntoOrigen} />
              <span className={styles.lineaPunteada} />
              <i className={styles.puntoDestino} />
            </div>
            <div className={styles.rutasCampos}>
              <label className={styles.campo}>
                <span>Recogemos en</span>
                <input
                  type="text"
                  placeholder="Barrio, calle o lugar"
                  value={recoger}
                  onChange={(e) => setRecoger(e.target.value)}
                />
              </label>
              <div className={styles.divisor} />
              <label className={styles.campo}>
                <span>Entregamos en</span>
                <input
                  type="text"
                  placeholder="Escribe a dónde vamos"
                  value={entregar}
                  onChange={(e) => setEntregar(e.target.value)}
                />
              </label>
            </div>
            <button
              type="button"
              className={styles.swap}
              onClick={intercambiar}
              aria-label="Intercambiar direcciones"
            >
              <ArrowDownUp size={16} aria-hidden="true" />
            </button>
          </div>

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
                  onClick={() => setActivo(s.id)}
                >
                  <img src={s.img} alt="" />
                  <b>{s.nombre}</b>
                </button>
              );
            })}
          </div>

          <button type="button" className={styles.cta} onClick={continuar}>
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
