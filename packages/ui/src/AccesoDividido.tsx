import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { CampoCelular } from './CampoCelular';
import { VideoAmbiente } from './VideoAmbiente';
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
  /** Video de fondo; `imagen` queda como portada y como respaldo si no carga. */
  video?: string;
  logo: string;
  aviso: string;
}

/** Foto a sangre con logo a un lado y el contenido al otro, en negro mate o claro. */
export function MarcoAcceso({
  titular,
  imagen,
  video,
  logo,
  aviso,
  claro: claroApp,
  ajustes,
  children,
}: Vitrina & {
  /** Si la app ya tiene tema, manda el de la app y sus propios botones van en `ajustes`. */
  claro?: boolean;
  ajustes?: ReactNode;
  children: (claro: boolean) => ReactNode;
}) {
  const [claroPropio, setClaro] = useState(
    () => localStorage.getItem('domix_acceso_claro') === '1',
  );
  const claro = claroApp ?? claroPropio;
  const cambiarTema = () => {
    localStorage.setItem('domix_acceso_claro', claro ? '0' : '1');
    setClaro(!claro);
  };
  return (
    <main className={`${styles.pagina} ${claro ? styles.claro : ''}`}>
      <section className={styles.vitrina} data-video={video ? '1' : undefined}>
        {video ? (
          <VideoAmbiente src={video} foto={imagen} className={styles.fondo} />
        ) : (
          <img src={imagen} alt="" className={styles.fondo} />
        )}
        <div className={styles.vitrinaTop}>
          <img
            src={logo}
            alt="Domix Mensajería y Logística"
            width="900"
            height="616"
            className={styles.logo}
          />
          <span className={styles.enLinea}>
            <i />
            En línea · Buenaventura ⇄ Cali
          </span>
        </div>

        <div className={styles.flotantes} aria-hidden="true">
          <div className={styles.notificacion}>
            <i>
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#fff"
                strokeWidth="2.1"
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
          <span className={styles.chipEstado}>
            <i />
            GPS en vivo · En camino
          </span>
        </div>

        <div className={styles.vitrinaPie}>
          <h2>{titular}</h2>
          <p className={styles.vitrinaSub}>
            Sigue tus servicios paso a paso y recibe notificaciones instantáneas por WhatsApp.
          </p>
          <div className={styles.stats} aria-hidden="true">
            <div>
              <b>1%</b>
              <span>en Puntos Domix</span>
            </div>
            <div>
              <b>60/90%</b>
              <span>para conductores</span>
            </div>
            <div>
              <b>35 min</b>
              <span>entre salidas a Cali</span>
            </div>
          </div>
        </div>
      </section>
      <section className={styles.panel}>
        {ajustes ? (
          <div className={styles.ajustes}>{ajustes}</div>
        ) : (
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
        )}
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
  onRecuperarClave,
  aviso2 = null,
  consultarGoogle,
  onGoogle,
  pie,
  ...vitrina
}: Vitrina & {
  area: string;
  /** Devuelve el motivo del rechazo, o null si entró. */
  onEntrar: (usuario: string, clave: string) => Promise<string | null>;
  /** Recuperación de clave dentro de la app (sin enviar a WhatsApp). */
  onRecuperarClave?: (usuario: string) => Promise<{ ok: boolean; mensaje: string }>;
  /** Mensaje de fuera (por ejemplo, un correo de Google sin acceso). */
  aviso2?: string | null;
  /** Dice si el servidor tiene Google encendido; si no, el botón no aparece. */
  consultarGoogle?: () => Promise<boolean>;
  onGoogle?: () => void;
  pie?: ReactNode;
}) {
  const [googleActivo, setGoogleActivo] = useState(false);
  useEffect(() => {
    if (!consultarGoogle) return;
    let vivo = true;
    void consultarGoogle()
      .then((si) => vivo && setGoogleActivo(si))
      .catch(() => undefined);
    return () => {
      vivo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [porCorreo, setPorCorreo] = useState(false);
  const [celular, setCelular] = useState('');
  const [correo, setCorreo] = useState('');
  const [clave, setClave] = useState('');
  const [verClave, setVerClave] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [recuperando, setRecuperando] = useState(false);
  const [otpEnviado, setOtpEnviado] = useState(false);
  const [codigoOtp, setCodigoOtp] = useState('');
  const [nuevaClave, setNuevaClave] = useState('');
  const [avisoRecuperar, setAvisoRecuperar] = useState<{ ok: boolean; mensaje: string } | null>(
    null,
  );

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

  const enviarRecuperacion = async (e: FormEvent) => {
    e.preventDefault();
    const usuario = porCorreo ? correo.trim() : celular;
    if (!usuario) {
      setError(
        porCorreo
          ? 'Escribe tu correo registrado para recuperar tu clave.'
          : 'Escribe tu celular registrado para recuperar tu clave.',
      );
      return;
    }
    setEnviando(true);
    setError(null);
    setAvisoRecuperar(null);
    try {
      if (onRecuperarClave) {
        const res = await onRecuperarClave(usuario);
        setAvisoRecuperar(res);
      } else if (!otpEnviado) {
        const resp = await fetch('https://api.domixmensajeria.com/api/auth/recuperar/enviar', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ usuario }),
        });
        const data = (await resp.json().catch(() => ({}))) as {
          ok?: boolean;
          mensaje?: string;
          error?: string;
        };
        if (resp.ok && data.ok) {
          setOtpEnviado(true);
          setAvisoRecuperar({
            ok: true,
            mensaje: data.mensaje || 'Te enviamos un código de 6 dígitos.',
          });
        } else {
          setAvisoRecuperar({
            ok: false,
            mensaje: 'No pudimos enviar el código ahora. Intenta de nuevo en unos minutos.',
          });
        }
      } else {
        if (codigoOtp.replace(/\D/g, '').length !== 6) {
          setError('Escribe el código de 6 dígitos que recibiste.');
          return;
        }
        if (nuevaClave.length < 6) {
          setError('La nueva clave debe tener al menos 6 caracteres.');
          return;
        }
        const resp = await fetch('https://api.domixmensajeria.com/api/auth/recuperar/confirmar', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            usuario,
            codigo: codigoOtp.replace(/\D/g, ''),
            nuevaClave,
          }),
        });
        const data = (await resp.json().catch(() => ({}))) as {
          ok?: boolean;
          mensaje?: string;
          error?: string;
        };
        if (resp.ok && data.ok) {
          setAvisoRecuperar({
            ok: true,
            mensaje: data.mensaje || 'Tu clave se actualizó. Ya puedes iniciar sesión.',
          });
          setOtpEnviado(false);
          setCodigoOtp('');
          setNuevaClave('');
        } else {
          setAvisoRecuperar({
            ok: false,
            mensaje:
              data.error === 'codigo_vencido'
                ? 'El código venció. Vuelve a pedir uno nuevo.'
                : data.error === 'codigo_incorrecto'
                  ? 'El código no es correcto. Revísalo e intenta de nuevo.'
                  : 'No pudimos actualizar tu clave. Intenta de nuevo.',
          });
        }
      }
    } catch {
      setAvisoRecuperar({
        ok: false,
        mensaje: 'No pudimos procesar la solicitud ahora. Intenta de nuevo en unos minutos.',
      });
    } finally {
      setEnviando(false);
    }
  };

  return (
    <MarcoAcceso {...vitrina}>
      {(claro) =>
        recuperando ? (
          <form onSubmit={(e) => void enviarRecuperacion(e)} noValidate>
            <h1>Recuperar clave</h1>
            <p className={styles.sub}>
              Sin salir de la app: escribe tu {porCorreo ? 'correo' : 'celular'} registrado y te
              indicamos cómo restablecerla.
            </p>
            {porCorreo ? (
              <label className={styles.campo}>
                Correo registrado
                <input
                  type="email"
                  autoComplete="email"
                  placeholder="tucorreo@ejemplo.com"
                  value={correo}
                  onChange={(e) => setCorreo(e.target.value)}
                />
              </label>
            ) : (
              <CampoCelular
                oscuro={!claro}
                etiqueta="Celular registrado"
                value={celular}
                onChange={setCelular}
              />
            )}
            {otpEnviado ? (
              <>
                <label className={styles.campo}>
                  Código de 6 dígitos
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    placeholder="123456"
                    value={codigoOtp}
                    onChange={(e) => setCodigoOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  />
                </label>
                <label className={styles.campo}>
                  Nueva clave
                  <input
                    type="password"
                    autoComplete="new-password"
                    placeholder="Mínimo 6 caracteres"
                    value={nuevaClave}
                    onChange={(e) => setNuevaClave(e.target.value)}
                  />
                </label>
              </>
            ) : null}
            {error ? (
              <p role="alert" className={styles.error}>
                {error}
              </p>
            ) : null}
            {avisoRecuperar ? (
              <p
                role="status"
                style={{
                  margin: 0,
                  padding: '12px 14px',
                  borderRadius: 14,
                  fontSize: 13.5,
                  lineHeight: 1.45,
                  fontWeight: 600,
                  color: avisoRecuperar.ok ? (claro ? '#2d5714' : '#c6f09c') : '#ff7a64',
                  background: avisoRecuperar.ok
                    ? claro
                      ? 'rgba(124,194,67,0.14)'
                      : 'rgba(124,194,67,0.14)'
                    : 'rgba(255,122,100,0.12)',
                  border: `1px solid ${avisoRecuperar.ok ? 'rgba(124,194,67,0.35)' : 'rgba(255,122,100,0.35)'}`,
                }}
              >
                {avisoRecuperar.mensaje}
              </p>
            ) : null}
            <button type="submit" className={styles.entrar} disabled={enviando}>
              {enviando ? 'Procesando…' : otpEnviado ? 'Confirmar nueva clave' : 'Enviar código'}
            </button>
            <div className={styles.alternos}>
              <button
                type="button"
                onClick={() => {
                  setPorCorreo((v) => !v);
                  setOtpEnviado(false);
                  setError(null);
                  setAvisoRecuperar(null);
                }}
              >
                {porCorreo ? 'Usar mi celular' : 'Usar mi correo'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setRecuperando(false);
                  setOtpEnviado(false);
                  setCodigoOtp('');
                  setNuevaClave('');
                  setError(null);
                  setAvisoRecuperar(null);
                }}
              >
                Volver a entrar
              </button>
            </div>
          </form>
        ) : (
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
              <div className={styles.claveWrap}>
                <input
                  type={verClave ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Tu clave"
                  value={clave}
                  onChange={(e) => setClave(e.target.value)}
                />
                <button
                  type="button"
                  className={styles.ojo}
                  onClick={() => setVerClave((v) => !v)}
                  aria-label={verClave ? 'Ocultar clave' : 'Ver clave'}
                  aria-pressed={verClave}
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
                    {verClave ? (
                      <>
                        <path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49" />
                        <path d="M14.084 14.158a3 3 0 0 1-4.242-4.242" />
                        <path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143" />
                        <path d="m2 2 20 20" />
                      </>
                    ) : (
                      <>
                        <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
                        <circle cx="12" cy="12" r="3" />
                      </>
                    )}
                  </svg>
                </button>
              </div>
            </label>
            {(error ?? aviso2) ? (
              <p role="alert" className={styles.error}>
                {error ?? aviso2}
              </p>
            ) : null}
            <button type="submit" className={styles.entrar} disabled={enviando}>
              {enviando ? 'Entrando…' : 'Entrar'}
            </button>
            <div className={styles.alternos}>
              <button type="button" onClick={() => setPorCorreo((v) => !v)}>
                {porCorreo ? 'Usar mi celular' : 'Usar mi correo'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setRecuperando(true);
                  setError(null);
                  setAvisoRecuperar(null);
                }}
              >
                Olvidé mi clave
              </button>
            </div>
            {pie ? <div className={styles.pie}>{pie}</div> : null}
          </form>
        )
      }
    </MarcoAcceso>
  );
}
