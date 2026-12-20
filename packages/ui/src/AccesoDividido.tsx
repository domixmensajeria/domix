import { useState, type FormEvent, type ReactNode } from 'react';
import { CampoCelular } from './CampoCelular';
import styles from './AccesoDividido.module.css';

export { styles as estilosAcceso };

export const LogoGoogle = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#4285f4"
      d="M23 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.2a5.3 5.3 0 0 1-2.3 3.5v2.9h3.7c2.2-2 3.4-5 3.4-8.5z"
    />
    <path
      fill="#34a853"
      d="M12 23.5c3.1 0 5.7-1 7.6-2.8l-3.7-2.9c-1 .7-2.3 1.1-3.9 1.1-3 0-5.5-2-6.4-4.7H1.8v3A11.5 11.5 0 0 0 12 23.5z"
    />
    <path fill="#fbbc05" d="M5.6 14.2a6.9 6.9 0 0 1 0-4.4v-3H1.8a11.5 11.5 0 0 0 0 10.4z" />
    <path
      fill="#ea4335"
      d="M12 5.1c1.7 0 3.2.6 4.4 1.7l3.3-3.3C17.7 1.6 15.1.5 12 .5A11.5 11.5 0 0 0 1.8 6.8l3.8 3C6.5 7.1 9 5.1 12 5.1z"
    />
  </svg>
);

interface Vitrina {
  titular: string;
  imagen: string;
  logo: string;
  aviso: string;
}

/** Foto a sangre con logo a un lado y el contenido al otro, en negro mate o claro. */
export function MarcoAcceso({
  titular,
  imagen,
  logo,
  aviso,
  children,
}: Vitrina & { children: (claro: boolean) => ReactNode }) {
  const [claro, setClaro] = useState(() => localStorage.getItem('domix_acceso_claro') === '1');
  const cambiarTema = () => {
    localStorage.setItem('domix_acceso_claro', claro ? '0' : '1');
    setClaro(!claro);
  };
  return (
    <main className={`${styles.pagina} ${claro ? styles.claro : ''}`}>
      <section className={styles.vitrina}>
        <img src={imagen} alt="" className={styles.fondo} />
        <img
          src={logo}
          alt="Domix Mensajería y Logística"
          width="900"
          height="616"
          className={styles.logo}
        />
        <div>
          <div className={styles.notificacion} aria-hidden="true">
            <i>
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#fff"
                strokeWidth="2"
              >
                <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
              </svg>
            </i>
            <p>
              <b>
                Domix <small>ahora</small>
              </b>
              {aviso}
            </p>
          </div>
          <h2>{titular}</h2>
        </div>
      </section>
      <section className={styles.panel}>
        <button
          type="button"
          className={styles.tema}
          onClick={cambiarTema}
          aria-label="Cambiar entre claro y oscuro"
        >
          <svg
            width="19"
            height="19"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            {claro ? (
              <path d="M20.5 14.2A8.5 8.5 0 1 1 9.8 3.5a7 7 0 0 0 10.7 10.7z" />
            ) : (
              <>
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
              </>
            )}
          </svg>
        </button>
        {children(claro)}
        <footer>
          Domix Mensajería y Logística ·{' '}
          <a href="https://domixmensajeria.com/privacidad">Privacidad</a>
        </footer>
      </section>
    </main>
  );
}

/** Ingreso con clave para repartidores, conductores y personal. */
export function AccesoDividido({
  area,
  onEntrar,
  googleActivo = false,
  onGoogle,
  pie,
  ...vitrina
}: Vitrina & {
  area: string;
  /** Devuelve el motivo del rechazo, o null si entró. */
  onEntrar: (usuario: string, clave: string) => Promise<string | null>;
  googleActivo?: boolean;
  onGoogle?: () => void;
  pie?: ReactNode;
}) {
  const [porCorreo, setPorCorreo] = useState(false);
  const [celular, setCelular] = useState('');
  const [correo, setCorreo] = useState('');
  const [clave, setClave] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const entrar = async (e: FormEvent) => {
    e.preventDefault();
    const usuario = porCorreo ? correo.trim() : celular;
    if (!usuario || !clave) {
      setError(porCorreo ? 'Escribe tu correo y tu clave.' : 'Escribe tu celular y tu clave.');
      return;
    }
    setEnviando(true);
    setError(null);
    const motivo = await onEntrar(usuario, clave);
    setEnviando(false);
    if (motivo) setError(motivo);
  };

  return (
    <MarcoAcceso {...vitrina}>
      {(claro) => (
        <form onSubmit={(e) => void entrar(e)} noValidate>
          <h1>Hola de nuevo</h1>
          <p className={styles.sub}>{area}</p>
          {googleActivo ? (
            <button type="button" className={styles.google} onClick={onGoogle}>
              <LogoGoogle />
              Continuar con Google
            </button>
          ) : null}
          {porCorreo ? (
            <label className={styles.campo}>
              Correo
              <input
                type="email"
                autoComplete="username"
                placeholder="tucorreo@ejemplo.com"
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
              />
            </label>
          ) : (
            <CampoCelular
              oscuro={!claro}
              etiqueta="Celular"
              value={celular}
              onChange={setCelular}
            />
          )}
          <label className={styles.campo}>
            Clave
            <input
              type="password"
              autoComplete="current-password"
              placeholder="Tu clave"
              value={clave}
              onChange={(e) => setClave(e.target.value)}
            />
          </label>
          {error ? (
            <p role="alert" className={styles.error}>
              {error}
            </p>
          ) : null}
          <button type="submit" className={styles.entrar} disabled={enviando}>
            {enviando ? 'Entrando…' : 'Entrar'}
          </button>
          <div className={styles.alternos}>
            <button type="button" onClick={() => setPorCorreo((v) => !v)}>
              {porCorreo ? 'Usar mi celular' : 'Usar mi correo'}
            </button>
            <a
              href="https://wa.me/573157924906?text=Hola%20Domix%2C%20olvid%C3%A9%20mi%20clave"
              target="_blank"
              rel="noreferrer"
            >
              Olvidé mi clave
            </a>
          </div>
          {pie ? <div className={styles.pie}>{pie}</div> : null}
        </form>
      )}
    </MarcoAcceso>
  );
}
