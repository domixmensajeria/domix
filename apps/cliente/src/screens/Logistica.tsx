import { caja_3d, ico_distribucion, ico_envios, ico_pedidos, ico_rastreo } from '@domix/assets';
import { copFormatter, cotizarAlmacenamientoB2B } from '@domix/core';
import { sonar, trackDomixEvent, trackWhatsAppClick, useTrasCarga } from '@domix/ui';
import {
  ArrowLeft,
  ArrowUpRight,
  Camera,
  MessageCircle,
  Minus,
  Plus,
  ScanLine,
  ShieldCheck,
  Truck,
  Warehouse,
} from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { BarraFlotante } from '../lib/BarraFlotante';
import { rutaDeCodigo } from '../lib/servicio';
import { Ajustes } from '../lib/Ajustes';
import styles from './Logistica.module.css';

const ESCALAS = [50, 100, 300];

/** Número que sube hasta su valor: el precio se siente vivo al mover las unidades. */
function useCuenta(valor: number): number {
  const [n, setN] = useState(valor);
  const desde = useRef(valor);
  useEffect(() => {
    const a = desde.current;
    let id = 0;
    let t0 = 0;
    const paso = (t: number) => {
      t0 ||= t;
      const k = Math.min(1, (t - t0) / 380);
      const v = a + (valor - a) * (1 - (1 - k) ** 3);
      desde.current = v;
      setN(k < 1 ? v : valor);
      if (k < 1) id = requestAnimationFrame(paso);
    };
    id = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(id);
  }, [valor]);
  return n;
}

/** Logística: el contenedor se llena solo, y de ahí salen los tres servicios y el cotizador. */
export function Logistica() {
  const listo = useTrasCarga();
  const navigate = useNavigate();
  const [codigo, setCodigo] = useState('');
  const [unidades, setUnidades] = useState(100);
  const [ciudad, setCiudad] = useState<'Buenaventura' | 'Cali'>('Buenaventura');
  const video = useRef<HTMLVideoElement | null>(null);
  const cotizador = useRef<HTMLElement | null>(null);
  const q = cotizarAlmacenamientoB2B({
    unidadesAlmacenadas: Math.max(1, unidades),
    tarifaUnidadMes: 1000,
    despachosEstimados: 15,
    tarifaDomicilioUnitario: 6000,
  });
  const mes = useCuenta(q.costoBodegajeMes);

  const rastrear = (e: FormEvent) => {
    e.preventDefault();
    const c = codigo.trim();
    if (!c) return;
    trackDomixEvent({ eventName: 'Search', metadata: { code: c, section: 'logistica' } });
    navigate(rutaDeCodigo(c));
  };
  const cotizar = () => {
    const href = `https://wa.me/573157924906?text=${encodeURIComponent(
      `Hola Domix, quiero guardar ${unidades} unidades en ${ciudad} (${copFormatter(q.costoBodegajeMes)} al mes) y despachar desde $6.000.`,
    )}`;
    trackWhatsAppClick({ href, label: 'Cotizar bodega', section: 'logistica' });
    window.open(href, '_blank', 'noopener');
  };
  const irACotizar = () =>
    cotizador.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  const mover = (n: number) => {
    sonar('toque');
    setUnidades(Math.min(5000, Math.max(10, n)));
  };

  return (
    <div className={styles.pantalla}>
      <section className={styles.portada}>
        <video
          ref={video}
          src={listo ? '/video/contenedor.mp4' : undefined}
          poster="/video/contenedor-inicio.webp"
          muted
          playsInline
          autoPlay={!window.matchMedia('(prefers-reduced-motion: reduce)').matches}
          preload="auto"
          onClick={(e) => {
            e.currentTarget.currentTime = 0;
            void e.currentTarget.play();
          }}
          aria-label="Un contenedor de Domix se llena de cajas"
        />
        <Link to="/" aria-label="Volver">
          <ArrowLeft size={19} />
        </Link>
        <Ajustes movil esquina />
        <div className={styles.titular}>
          <h1>
            Tu carga,
            <br />
            en buenas manos
          </h1>
          <p>Bodega, reparto y envíos entre Buenaventura y Cali.</p>
        </div>
        <form onSubmit={rastrear} className={styles.rastreo}>
          <img src={ico_rastreo} alt="" />
          <input
            value={codigo}
            onChange={(e) => setCodigo(e.target.value)}
            placeholder="Código de tu envío"
            aria-label="Código de tu envío o tiquete"
            autoCapitalize="none"
          />
          <button type="submit" aria-label="Rastrear">
            <ScanLine size={19} aria-hidden="true" />
          </button>
        </form>
      </section>

      <main className={styles.cuerpo}>
        <div className={styles.mosaico}>
          <Link to="/cali/encomienda" className={styles.heroe}>
            <span className={styles.recorte}>
              <img src={caja_3d} alt="" />
              <b>Paquete a Cali</b>
              <small>Desde $26.000, sale todos los días</small>
            </span>
            <i>
              <ArrowUpRight size={24} aria-hidden="true" />
            </i>
          </Link>
          <Link to="/masiva" className={styles.ficha} data-tono="verde">
            <b>Reparto masivo</b>
            <small>$4.000 por punto</small>
            <img src={ico_distribucion} alt="" />
          </Link>
          <button type="button" className={styles.ficha} data-tono="cielo" onClick={irACotizar}>
            <b>Bodega</b>
            <small>Desde $1.000 al mes</small>
            <img src={ico_pedidos} alt="" />
          </button>
        </div>

        <section ref={cotizador} className={styles.bodega} aria-label="Cotiza tu bodega">
          <header>
            <h2>Tu bodega</h2>
            <div role="group" aria-label="Ciudad">
              {(['Buenaventura', 'Cali'] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-pressed={ciudad === c}
                  onClick={() => {
                    sonar('toque');
                    setCiudad(c);
                  }}
                >
                  {c}
                </button>
              ))}
            </div>
          </header>
          {/* La estantería se llena según las unidades */}
          <div className={styles.estante} aria-hidden="true">
            {Array.from({ length: 24 }, (_, i) => {
              const lleno =
                i < Math.max(1, Math.round(24 * Math.min(1, Math.sqrt(unidades / 1000))));
              return (
                <s
                  key={i}
                  data-on={lleno || undefined}
                  style={{ '--i': i % 12, '--alto': `${62 + ((i * 37) % 36)}%` } as CSSProperties}
                />
              );
            })}
          </div>
          <div className={styles.precio}>
            <div>
              <b>{copFormatter(mes)}</b>
              <small>al mes por {unidades} unidades</small>
            </div>
            <span>
              <button
                type="button"
                aria-label="Menos unidades"
                onClick={() => mover(unidades - 10)}
              >
                <Minus size={17} />
              </button>
              <button type="button" aria-label="Más unidades" onClick={() => mover(unidades + 10)}>
                <Plus size={17} />
              </button>
            </span>
          </div>
          <input
            type="range"
            min={10}
            max={1000}
            step={10}
            value={Math.min(1000, unidades)}
            aria-label="Unidades que guardas"
            style={{ '--v': `${((Math.min(1000, unidades) - 10) / 990) * 100}%` } as CSSProperties}
            onChange={(e) => setUnidades(Number(e.target.value))}
          />
          <div className={styles.escalas}>
            {ESCALAS.map((n) => (
              <button key={n} type="button" aria-pressed={unidades === n} onClick={() => mover(n)}>
                {n}
              </button>
            ))}
            <span>unidades</span>
          </div>
        </section>

        <ol className={styles.pasos}>
          {(
            [
              [Truck, 'Recogemos', 'En tu local o en el puerto'],
              [Camera, 'Contamos', 'Acta y foto de cada ingreso'],
              [Warehouse, 'Guardamos', 'Sin arriendo ni mínimos'],
              [ShieldCheck, 'Entregamos', 'Con PIN, desde $6.000'],
            ] as const
          ).map(([I, t, d]) => (
            <li key={t}>
              <i>
                <I size={19} strokeWidth={1.8} aria-hidden="true" />
              </i>
              <div>
                <b>{t}</b>
                <small>{d}</small>
              </div>
            </li>
          ))}
        </ol>

        <button type="button" className={styles.asesor} onClick={cotizar}>
          <img src={ico_envios} alt="" />
          <span>
            <b>Habla con un asesor</b>
            <small>Te cotiza por WhatsApp</small>
          </span>
          <MessageCircle size={20} aria-hidden="true" />
        </button>
      </main>
      <BarraFlotante enPagina={false} accion={{ texto: 'Cotizar bodega', onClick: cotizar }} />
    </div>
  );
}
