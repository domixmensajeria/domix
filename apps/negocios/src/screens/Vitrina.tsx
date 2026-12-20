import { appUrl } from '@domix/core/links';
import { ArrowRight } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import styles from './Vitrina.module.css';

/** Pantallas reales de la app con datos de ejemplo (capturadas a 2x). */
const PANTALLAS = [
  {
    foto: 'seguimiento',
    titulo: 'Lo ves llegar',
    texto: 'Mapa en vivo, hora de llegada y quién lo lleva.',
  },
  {
    foto: 'orden',
    titulo: 'Cada orden, clara',
    texto: 'Ruta, precio, placa y código en un solo recibo.',
  },
  {
    foto: 'puesto',
    titulo: 'Eliges tu puesto',
    texto: 'El carro visto desde arriba. Tocas y se enciende.',
  },
  { foto: 'pase', titulo: 'Subes con tu pase', texto: 'Código QR, hora, placa y equipaje.' },
];

/** Lleva cualquier código a la app: DX- es un puesto a Cali, el resto son envíos. */
export function Rastreo({ id }: { id: string }) {
  const [codigo, setCodigo] = useState('');
  const rastrear = (e: FormEvent) => {
    e.preventDefault();
    const c = codigo.trim();
    if (!c) return;
    const ruta = /^DX-/i.test(c)
      ? `/cali/ticket?codigo=${encodeURIComponent(c.toUpperCase())}`
      : `/seguimiento/${encodeURIComponent(/^[0-9a-f]{8}$/i.test(c) ? c.toLowerCase() : c)}`;
    window.location.href = appUrl('cliente', ruta);
  };
  return (
    <form onSubmit={rastrear} className={styles.rastreo}>
      <label htmlFor={id}>Rastrea tu envío o tu viaje</label>
      <div>
        <input
          id={id}
          value={codigo}
          onChange={(e) => setCodigo(e.target.value)}
          placeholder="Tu código"
          autoCapitalize="none"
          autoComplete="off"
        />
        <button type="submit" aria-label="Rastrear">
          <ArrowRight size={20} aria-hidden="true" />
        </button>
      </div>
    </form>
  );
}

export function Vitrina() {
  return (
    <section id="seguimiento" className={styles.seccion}>
      <div className={styles.interior}>
        <header>
          <div>
            <h2>Síguelo todo, en vivo</h2>
            <p>
              La misma app para tu negocio, tus clientes y tus viajes a Cali. Se abre en el
              navegador.
            </p>
          </div>
          <Rastreo id="codigo-vitrina" />
        </header>
        <ul className={styles.pantallas}>
          {PANTALLAS.map((p) => (
            <li key={p.foto}>
              <div className={styles.telefono}>
                <img
                  src={`/app/${p.foto}.webp`}
                  width="780"
                  height="1688"
                  alt={`Pantalla de la app: ${p.titulo}`}
                  loading="lazy"
                  decoding="async"
                />
              </div>
              <h3>{p.titulo}</h3>
              <p>{p.texto}</p>
            </li>
          ))}
        </ul>
        <footer>
          <a
            href={appUrl('cliente', '/')}
            data-track-event="ViewContent"
            data-track-label="Vitrina abrir app"
          >
            Abrir la app
          </a>
          <small>Pantallas reales de la app con datos de ejemplo.</small>
        </footer>
      </div>
    </section>
  );
}
