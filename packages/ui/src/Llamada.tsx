import { ChevronDown, Mic, MicOff, Phone, PhoneOff, ShieldCheck } from 'lucide-react';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import s from './Llamada.module.css';
import { sonar } from './sonidos';
import { abrirLinea, pedirMicrofono, type Linea } from './voz';

export interface PuertoLlamadas {
  iniciar: (
    hilo: string,
  ) => Promise<{ ok: boolean; id?: string; clave?: string; con?: string | null; error?: string }>;
  /** La llamada que me está entrando ahora, si hay. */
  mia: () => Promise<{
    ok: boolean;
    id?: string;
    clave?: string;
    hilo?: string;
    con?: string | null;
  }>;
  cambiar: (
    id: string,
    clave: string,
    estado: 'en_curso' | 'terminada' | 'rechazada' | 'consulta',
  ) => Promise<{ ok: boolean; estado?: string }>;
  /** Avisa cuando puede haber una llamada; devuelve cómo dejar de escuchar. */
  escuchar: (f: () => void) => () => void;
  /** Dirección de la sala de voz. */
  sala: (id: string) => string;
}
type Fase = 'llamando' | 'entrante' | 'conectando' | 'hablando' | 'fin';
interface Viva {
  id: string;
  clave: string;
  con: string;
  fase: Fase;
  nota?: string;
  desde?: number;
}

const Contexto = createContext<((hilo: string, con?: string | null) => void) | null>(null);
/** Llama a la otra persona de un chat. `null` donde no hay llamadas. */
export const useLlamar = () => useContext(Contexto);

const reloj = (n: number) => `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, '0')}`;
const TEXTO: Record<Fase, string> = {
  llamando: 'Llamando…',
  entrante: 'Te está llamando',
  conectando: 'Conectando…',
  hablando: 'En llamada',
  fin: 'Llamada terminada',
};

export function LlamadaProvider({
  puerto,
  children,
}: {
  puerto: PuertoLlamadas;
  children: ReactNode;
}) {
  const [v, setV] = useState<Viva | null>(null);
  const [mudo, setMudo] = useState(false);
  const [chica, setChica] = useState(false);
  const [seg, setSeg] = useState(0);
  const linea = useRef<Linea | null>(null);
  const actual = useRef<Viva | null>(null);
  const cara = useRef<HTMLElement | null>(null);
  const espera = useRef(0);
  const p = useRef(puerto);
  useEffect(() => {
    p.current = puerto;
  });

  const poner = useCallback((x: Viva | null) => {
    actual.current = x;
    setV(x);
  }, []);

  /** Suelta el micrófono, deja ver el resultado un momento y cierra. */
  const terminar = useCallback(
    (nota?: string, avisar: 'terminada' | 'rechazada' | null = 'terminada') => {
      const x = actual.current;
      if (!x || x.fase === 'fin') return;
      window.clearTimeout(espera.current);
      linea.current?.colgar();
      linea.current = null;
      if (avisar) void p.current.cambiar(x.id, x.clave, avisar);
      poner({ ...x, fase: 'fin', ...(nota ? { nota } : {}) });
      setChica(false);
      window.setTimeout(
        () => {
          if (actual.current?.id === x.id) poner(null);
        },
        nota ? 2600 : 1100,
      );
    },
    [poner],
  );

  const conectar = useCallback(
    async (x: Viva, microfono: MediaStream) => {
      setMudo(false);
      setSeg(0);
      linea.current = await abrirLinea(
        p.current.sala(x.id),
        x.clave,
        microfono,
        (e) => {
          const y = actual.current;
          if (!y || y.id !== x.id || y.fase === 'fin') return;
          if (e === 'entro') {
            window.clearTimeout(espera.current);
            if (!y.desde) sonar('listo');
            poner({ ...y, fase: 'hablando', desde: y.desde ?? Date.now() });
          } else if (e === 'salio') {
            // Puede ser un cambio de red: se le da un momento para volver.
            poner({ ...y, fase: 'conectando' });
            espera.current = window.setTimeout(() => terminar('Se perdió la conexión'), 15000);
          } else if (e === 'colgar') terminar();
          else if (e === 'cayo') terminar('Se perdió la conexión');
        },
        (yo, otro) =>
          cara.current?.style.setProperty(
            '--voz',
            String(Math.min(1, Math.max(otro, yo * 0.4) * 3)),
          ),
      );
      // Colgó mientras se preparaba el audio.
      if (actual.current?.id !== x.id || actual.current.fase === 'fin') {
        linea.current.colgar();
        linea.current = null;
      }
    },
    [poner, terminar],
  );

  const sinMicro = 'Activa el permiso del micrófono para llamar.';
  const llamar = useCallback(
    (hilo: string, con?: string | null) => {
      if (actual.current) return setChica(false);
      const provisional: Viva = { id: '', clave: '', con: con || 'Domix', fase: 'llamando' };
      poner(provisional);
      const fallo = (nota: string) => {
        poner({ ...provisional, fase: 'fin', nota });
        window.setTimeout(() => actual.current?.id === '' && poner(null), 3200);
      };
      void (async () => {
        let microfono: MediaStream;
        try {
          microfono = await pedirMicrofono();
        } catch {
          return fallo(sinMicro);
        }
        const soltar = () => microfono.getTracks().forEach((t) => t.stop());
        const r = await p.current.iniciar(hilo);
        if (!r.ok || !r.id || !r.clave) {
          soltar();
          return fallo(r.error ?? 'No se pudo llamar. Revisa tu internet.');
        }
        // Se arrepintió antes de que empezara a sonar.
        if (actual.current !== provisional) {
          soltar();
          return void p.current.cambiar(r.id, r.clave, 'terminada');
        }
        const x: Viva = {
          id: r.id,
          clave: r.clave,
          con: con || r.con || 'Domix',
          fase: 'llamando',
        };
        poner(x);
        espera.current = window.setTimeout(() => terminar('No contestó'), 42000);
        await conectar(x, microfono).catch(() => terminar('No se pudo abrir el audio'));
      })();
    },
    [conectar, poner, terminar],
  );

  const contestar = async () => {
    const x = actual.current;
    if (!x) return;
    poner({ ...x, fase: 'conectando' });
    let microfono: MediaStream;
    try {
      microfono = await pedirMicrofono();
    } catch {
      return terminar(sinMicro, 'rechazada');
    }
    const r = await p.current.cambiar(x.id, x.clave, 'en_curso');
    if (!r.ok) {
      microfono.getTracks().forEach((t) => t.stop());
      return terminar('La llamada ya terminó', null);
    }
    espera.current = window.setTimeout(() => terminar('Se perdió la conexión'), 15000);
    await conectar(x, microfono).catch(() => terminar('No se pudo abrir el audio'));
  };

  // ¿Me llaman? Se pregunta al abrir la app y con cada aviso en vivo.
  useEffect(() => {
    let vivo = true;
    const mirar = async () => {
      if (actual.current && actual.current.fase !== 'entrante') return;
      const r = await p.current.mia().catch(() => null);
      if (!vivo || !r) return;
      if (r.ok && r.id && r.clave) {
        if (!actual.current)
          poner({ id: r.id, clave: r.clave, con: r.con || 'Domix', fase: 'entrante' });
      } else if (actual.current?.fase === 'entrante') terminar('Llamada perdida', null);
    };
    const t = window.setTimeout(() => void mirar(), 600);
    const callar = puerto.escuchar(() => void mirar());
    return () => {
      vivo = false;
      window.clearTimeout(t);
      callar();
    };
  }, [puerto, poner, terminar]);

  const fase = v?.fase;
  const id = v?.id;
  const clave = v?.clave;
  // Mientras suena: timbre, vibración y vigilar si el otro rechazó o ya no llama.
  useEffect(() => {
    if (!id || !clave || (fase !== 'llamando' && fase !== 'entrante')) return;
    const timbre = () => {
      sonar(fase === 'entrante' ? 'oferta' : 'aviso');
      if (fase === 'entrante') navigator.vibrate?.([500, 250, 500]);
    };
    timbre();
    const a = window.setInterval(timbre, fase === 'entrante' ? 2200 : 3600);
    const b = window.setInterval(() => {
      void p.current.cambiar(id, clave, 'consulta').then((r) => {
        const e = r.estado;
        if (e === 'rechazada') terminar('No puede contestar ahora', null);
        else if (e === 'perdida' || e === 'terminada')
          terminar(fase === 'entrante' ? 'Llamada perdida' : 'No contestó', null);
      });
    }, 2500);
    return () => {
      window.clearInterval(a);
      window.clearInterval(b);
      navigator.vibrate?.(0);
    };
  }, [id, clave, fase, terminar]);
  useEffect(() => {
    if (fase !== 'hablando') return;
    const t = window.setInterval(
      () => setSeg((Date.now() - (actual.current?.desde ?? Date.now())) / 1000),
      500,
    );
    let candado: WakeLockSentinel | null = null;
    void navigator.wakeLock
      ?.request('screen')
      .then((c) => {
        candado = c;
      })
      .catch(() => undefined);
    return () => {
      window.clearInterval(t);
      void candado?.release().catch(() => undefined);
    };
  }, [fase]);
  // Al cerrar la pestaña se cuelga: el otro no se queda esperando.
  useEffect(() => {
    const irse = () => linea.current?.colgar();
    window.addEventListener('pagehide', irse);
    return () => window.removeEventListener('pagehide', irse);
  }, []);

  const estado = v?.nota ?? (fase === 'hablando' ? reloj(seg) : fase ? TEXTO[fase] : '');
  const colgar = () =>
    v?.id ? terminar(undefined, fase === 'entrante' ? 'rechazada' : 'terminada') : poner(null);

  return (
    <Contexto.Provider value={useMemo(() => llamar, [llamar])}>
      {children}
      {v
        ? createPortal(
            chica ? (
              <button type="button" className={s.pastilla} onClick={() => setChica(false)}>
                <Phone size={17} aria-hidden="true" />
                <b translate="no">{v.con}</b>
                <span>{estado}</span>
              </button>
            ) : (
              <section
                className={s.llamada}
                data-fase={v.fase}
                role="dialog"
                aria-modal="true"
                aria-label={`Llamada con ${v.con}`}
                ref={cara}
              >
                {fase === 'hablando' ? (
                  <button
                    type="button"
                    className={s.bajar}
                    onClick={() => setChica(true)}
                    aria-label="Seguir usando la app"
                  >
                    <ChevronDown size={24} aria-hidden="true" />
                  </button>
                ) : null}
                <div className={s.quien}>
                  <i aria-hidden="true">
                    <u />
                    <u />
                    <span>{v.con.slice(0, 1).toUpperCase()}</span>
                  </i>
                  <h2 translate="no">{v.con}</h2>
                  <p role="status">{estado}</p>
                </div>
                <p className={s.segura}>
                  <ShieldCheck size={17} aria-hidden="true" /> Por Domix, sin mostrar tu número
                </p>
                {fase === 'fin' ? null : (
                  <div className={s.mandos}>
                    {fase === 'entrante' ? (
                      <>
                        <button type="button" data-rojo onClick={colgar}>
                          <i>
                            <PhoneOff size={28} aria-hidden="true" />
                          </i>
                          Rechazar
                        </button>
                        <button type="button" data-verde onClick={() => void contestar()}>
                          <i>
                            <Phone size={28} aria-hidden="true" />
                          </i>
                          Contestar
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          aria-pressed={mudo}
                          onClick={() => {
                            linea.current?.silenciar(!mudo);
                            setMudo(!mudo);
                          }}
                        >
                          <i>
                            {mudo ? (
                              <MicOff size={26} aria-hidden="true" />
                            ) : (
                              <Mic size={26} aria-hidden="true" />
                            )}
                          </i>
                          {mudo ? 'Activar' : 'Silenciar'}
                        </button>
                        <button type="button" data-rojo onClick={colgar}>
                          <i>
                            <PhoneOff size={28} aria-hidden="true" />
                          </i>
                          Colgar
                        </button>
                      </>
                    )}
                  </div>
                )}
              </section>
            ),
            document.body,
          )
        : null}
    </Contexto.Provider>
  );
}
