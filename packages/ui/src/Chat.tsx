import {
  ArrowLeft,
  Camera,
  Check,
  CheckCheck,
  FileText,
  LoaderCircle,
  Mic,
  Paperclip,
  Pause,
  Phone,
  Play,
  SendHorizontal,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ACEPTA, deB64, grabar, prepararArchivo, type ArchivoListo } from './archivos';
import s from './Chat.module.css';
import { useLlamar } from './Llamada';
import { sonar } from './sonidos';

export interface MensajeChat {
  id: number;
  rol: string;
  nombre: string | null;
  texto: string | null;
  mime: string | null;
  archivo: string | null;
  seg: number | null;
  peso: number | null;
  creado_at: string;
}
export interface DatosChat {
  ok: boolean;
  rol: string;
  abierto: boolean;
  titulo: string;
  con: { nombre: string | null; telefono: string | null };
  leido_hasta: number | null;
  mensajes: MensajeChat[];
}
type Resp<T> = PromiseLike<{ data: T | null; error: Error | null }>;
export interface PuertoChat {
  listar: (desde: number) => Resp<DatosChat>;
  enviar: (m: {
    texto?: string;
    archivo?: ArchivoListo;
    nota?: boolean;
  }) => Resp<{ ok: boolean; error?: string; bloqueado?: string }>;
  archivo: (id: number) => Resp<ArchivoListo | null>;
  /** Avisa cuando hay algo nuevo; devuelve cómo dejar de escuchar. */
  escuchar: (f: () => void) => () => void;
}

const reloj = (n: number) => `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, '0')}`;
const hora = (iso: string) =>
  new Date(iso).toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' });
const dia = (iso: string) => {
  const d = new Date(iso);
  const n = Math.round(
    (new Date().setHours(0, 0, 0, 0) - new Date(d).setHours(0, 0, 0, 0)) / 864e5,
  );
  return n === 0
    ? 'Hoy'
    : n === 1
      ? 'Ayer'
      : d.toLocaleDateString('es-CO', { day: 'numeric', month: 'long' });
};
const peso = (b: number) =>
  b > 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`;
const telIntl = (t: string) => {
  const n = t.replace(/\D/g, '');
  return n.length === 10 ? `+57${n}` : `+${n}`;
};

/** Nota de voz con barras que avanzan; el sonido se baja al tocar reproducir. */
function Voz({ m, traer }: { m: MensajeChat; traer: () => Promise<string | null> }) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [suena, setSuena] = useState(false);
  const [va, setVa] = useState(0);
  const total = m.seg ?? 1;
  const tocar = async () => {
    if (!audio.current) {
      const url = await traer();
      if (!url) return;
      const a = new Audio(url);
      a.ontimeupdate = () => setVa(a.currentTime);
      a.onended = () => {
        setSuena(false);
        setVa(0);
      };
      audio.current = a;
    }
    if (suena) audio.current.pause();
    else await audio.current.play().catch(() => undefined);
    setSuena(!suena);
  };
  useEffect(() => () => audio.current?.pause(), []);
  return (
    <div className={s.voz}>
      <button type="button" aria-label={suena ? 'Pausar' : 'Escuchar'} onClick={() => void tocar()}>
        {suena ? <Pause size={18} /> : <Play size={18} />}
      </button>
      <span aria-hidden="true">
        {Array.from({ length: 26 }, (_, i) => (
          <i
            key={i}
            data-ya={i / 26 < va / total || undefined}
            style={{ height: `${26 + ((m.id * 37 + i * i * 13 + i * 29) % 68)}%` }}
          />
        ))}
      </span>
      <small>{reloj(suena || va ? va : total)}</small>
    </div>
  );
}

function Foto({
  traer,
  abrir,
}: {
  traer: () => Promise<string | null>;
  abrir: (u: string) => void;
}) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let vivo = true;
    void traer().then((u) => vivo && setUrl(u));
    return () => {
      vivo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <button
      type="button"
      className={s.foto}
      onClick={() => url && abrir(url)}
      aria-label="Ver foto"
    >
      {url ? <img src={url} alt="Foto del chat" /> : <LoaderCircle size={22} />}
    </button>
  );
}

/**
 * Chat de Domix, igual en todas las apps: texto, notas de voz, fotos, documentos y llamadas por la
 * app. Nadie ve el número del otro, y lo que no se puede escribir sale en una alerta. No sabe de la base: recibe un puerto con lo que puede hacer.
 */
export function Chat({
  puerto,
  hilo,
  detalle,
  onVolver,
  rapidas = [],
  acciones,
  notas = false,
  alto,
}: {
  puerto: PuertoChat;
  /** Con el hilo aparece el botón de llamar dentro de la app. */
  hilo?: string;
  /** Abre el pedido, el viaje o el caso del que se habla. */
  detalle?: { texto: string; abrir: () => void };
  onVolver?: () => void;
  /** Respuestas de un toque. */
  rapidas?: readonly string[];
  acciones?: ReactNode;
  /** El equipo puede dejar notas que el cliente no ve. */
  notas?: boolean;
  /** Ocupa el alto de su contenedor en vez de la pantalla. */
  alto?: 'contenedor';
}) {
  const [d, setD] = useState<DatosChat | null>(null);
  const [mal, setMal] = useState(false);
  const [texto, setTexto] = useState('');
  const [nota, setNota] = useState(false);
  const [mandando, setMandando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [alerta, setAlerta] = useState<{ motivo: string; texto: string } | null>(null);
  const llamar = useLlamar();
  const [grande, setGrande] = useState<string | null>(null);
  const [voz, setVoz] = useState<Awaited<ReturnType<typeof grabar>> | null>(null);
  const [seg, setSeg] = useState(0);
  const [ondas, setOndas] = useState<number[]>([]);
  const lista = useRef<HTMLDivElement | null>(null);
  const urls = useRef(new Map<number, Promise<string | null>>());
  const ultimo = useRef(0);
  const p = useRef(puerto);
  useEffect(() => {
    p.current = puerto;
  });

  const cargar = useCallback(async () => {
    const { data } = await p.current.listar(0);
    if (!data?.ok) return setMal(true);
    setMal(false);
    const nuevo = data.mensajes.at(-1);
    if (nuevo && ultimo.current && nuevo.id > ultimo.current && nuevo.rol !== data.rol)
      sonar('aviso');
    ultimo.current = nuevo?.id ?? 0;
    setD(data);
  }, []);
  useEffect(() => {
    const t0 = window.setTimeout(() => void cargar(), 0);
    const t = window.setInterval(() => void cargar(), 6000);
    const callar = p.current.escuchar(() => void cargar());
    const guardadas = urls.current;
    return () => {
      window.clearTimeout(t0);
      window.clearInterval(t);
      callar();
      guardadas.forEach((u) => void u.then((x) => x && URL.revokeObjectURL(x)));
    };
  }, [cargar]);
  const n = d?.mensajes.length ?? 0;
  useEffect(() => {
    const l = lista.current;
    if (l) l.scrollTop = l.scrollHeight;
  }, [n]);

  const traer = (id: number) => {
    let u = urls.current.get(id);
    if (!u) {
      u = Promise.resolve(p.current.archivo(id)).then(({ data }) =>
        data ? URL.createObjectURL(deB64(data.b64, data.mime)) : null,
      );
      urls.current.set(id, u);
    }
    return u;
  };
  const enviar = async (m: { texto?: string; archivo?: ArchivoListo }) => {
    setMandando(true);
    setError(null);
    const { data, error: fallo } = await p.current.enviar({ ...m, ...(nota ? { nota } : {}) });
    setMandando(false);
    if (data?.bloqueado) {
      navigator.vibrate?.(120);
      setAlerta({ motivo: data.bloqueado, texto: data.error ?? '' });
      void cargar();
      return false;
    }
    if (fallo || !data?.ok) {
      setError(data?.error ?? 'No se envió. Revisa tu internet y toca enviar otra vez.');
      return false;
    }
    await cargar();
    return true;
  };
  const mandarTexto = async () => {
    const t = texto.trim();
    if (!t || mandando) return;
    if (await enviar({ texto: t })) setTexto('');
  };
  const adjuntar = async (f: File | undefined) => {
    if (!f) return;
    try {
      await enviar({ archivo: await prepararArchivo(f) });
    } catch (e) {
      setError((e as Error).message);
    }
  };
  const empezar = async () => {
    setError(null);
    try {
      setSeg(0);
      setOndas([]);
      setVoz(await grabar());
    } catch {
      setError('Activa el permiso del micrófono para grabar.');
    }
  };
  useEffect(() => {
    if (!voz) return;
    const a = window.setInterval(() => setOndas((o) => [...o.slice(-38), voz.nivel()]), 90);
    const b = window.setInterval(() => setSeg((x) => x + 1), 1000);
    return () => {
      window.clearInterval(a);
      window.clearInterval(b);
    };
  }, [voz]);
  const soltarVoz = async () => {
    if (!voz) return;
    const g = voz;
    setVoz(null);
    try {
      await enviar({ archivo: await g.terminar() });
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const tel = d?.con.telefono;
  const nodo = (
    <section className={s.chat} data-alto={alto} aria-label={d?.titulo ?? 'Chat'}>
      <header className={s.cabeza}>
        {onVolver ? (
          <button type="button" aria-label="Volver" onClick={onVolver} className={s.redondo}>
            <ArrowLeft size={19} />
          </button>
        ) : null}
        <i className={s.cara} aria-hidden="true">
          {(d?.con.nombre ?? 'D').slice(0, 1).toUpperCase()}
        </i>
        <div>
          <b>{d?.con.nombre ?? 'Chat'}</b>
          <span>{d?.titulo ?? ''}</span>
        </div>
        {detalle ? (
          <button type="button" className={s.ver} onClick={detalle.abrir}>
            {detalle.texto}
          </button>
        ) : null}
        {/* El número solo lo ve el equipo de Domix. */}
        {tel && d?.rol === 'equipo' ? (
          <a href={`tel:${telIntl(tel)}`} className={s.ver}>
            {tel}
          </a>
        ) : null}
        {hilo && llamar && d?.abierto ? (
          <button
            type="button"
            aria-label={`Llamar a ${d.con.nombre ?? 'Domix'}`}
            className={s.redondo}
            data-verde
            onClick={() => llamar(hilo, d.con.nombre)}
          >
            <Phone size={19} />
          </button>
        ) : null}
        {acciones}
      </header>

      <div className={s.lista} ref={lista} role="log" aria-live="polite">
        {mal ? (
          <p className={s.vacio}>No tienes acceso a este chat o ya no existe.</p>
        ) : d && !n ? (
          <p className={s.vacio}>Escribe, graba una nota de voz o envía una foto.</p>
        ) : null}
        {d?.mensajes.map((m, i) => {
          const mio = m.rol === d.rol || (m.rol === 'nota' && d.rol === 'equipo');
          const nuevoDia = i === 0 || dia(m.creado_at) !== dia(d.mensajes[i - 1]!.creado_at);
          return (
            <div key={m.id} className={s.grupo}>
              {nuevoDia ? <time className={s.dia}>{dia(m.creado_at)}</time> : null}
              {m.rol === 'sistema' ? (
                <p className={s.sistema}>{m.texto}</p>
              ) : (
                <div
                  className={s.burbuja}
                  data-mio={mio || undefined}
                  data-nota={m.rol === 'nota' || undefined}
                >
                  {m.rol === 'nota' ? <em>Nota interna, {m.nombre}</em> : null}
                  {!mio && m.rol === 'equipo' && d.con.nombre !== 'Soporte Domix' ? (
                    <em>Domix</em>
                  ) : null}
                  {m.mime?.startsWith('image/') ? (
                    <Foto traer={() => traer(m.id)} abrir={setGrande} />
                  ) : m.mime?.startsWith('audio/') ? (
                    <Voz m={m} traer={() => traer(m.id)} />
                  ) : m.mime ? (
                    <button
                      type="button"
                      className={s.documento}
                      onClick={() =>
                        void traer(m.id).then((u) => {
                          if (!u) return;
                          const a = document.createElement('a');
                          a.href = u;
                          a.download = m.archivo ?? 'archivo';
                          a.click();
                        })
                      }
                    >
                      <FileText size={24} />
                      <span>
                        <b>{m.archivo}</b>
                        <small>{peso(m.peso ?? 0)}</small>
                      </span>
                    </button>
                  ) : null}
                  {m.texto ? <p translate="no">{m.texto}</p> : null}
                  <small className={s.hora}>
                    {hora(m.creado_at)}
                    {mio && m.rol !== 'nota' ? (
                      m.id <= (d.leido_hasta ?? 0) ? (
                        <CheckCheck size={14} aria-label="Leído" />
                      ) : (
                        <Check size={14} aria-label="Enviado" />
                      )
                    ) : null}
                  </small>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {d && !d.abierto ? (
        <p className={s.cerrado}>Este chat ya se cerró. Si necesitas algo, entra a Soporte.</p>
      ) : d ? (
        <footer className={s.pie}>
          {error ? (
            <p role="alert" className={s.error}>
              {error}
            </p>
          ) : null}
          {rapidas.length && !texto && !voz ? (
            <div className={s.rapidas}>
              {rapidas.map((r) => (
                <button
                  key={r}
                  type="button"
                  disabled={mandando}
                  onClick={() => void enviar({ texto: r })}
                >
                  {r}
                </button>
              ))}
            </div>
          ) : null}
          {notas ? (
            <div className={s.modo} role="group" aria-label="Tipo de mensaje">
              <button type="button" aria-pressed={!nota} onClick={() => setNota(false)}>
                Responder
              </button>
              <button type="button" aria-pressed={nota} onClick={() => setNota(true)}>
                Nota interna
              </button>
            </div>
          ) : null}
          {voz ? (
            <div className={s.barra} data-graba>
              <button
                type="button"
                aria-label="Borrar la nota"
                className={s.redondo}
                onClick={() => {
                  voz.cancelar();
                  setVoz(null);
                }}
              >
                <Trash2 size={19} />
              </button>
              <span className={s.ondas} aria-label="Grabando">
                {ondas.map((o, i) => (
                  <i key={i} style={{ height: `${12 + o * 88}%` }} />
                ))}
              </span>
              <b>{reloj(seg)}</b>
              <button
                type="button"
                aria-label="Enviar la nota de voz"
                className={s.enviar}
                onClick={() => void soltarVoz()}
              >
                <SendHorizontal size={19} />
              </button>
            </div>
          ) : (
            <form
              className={s.barra}
              data-nota={nota || undefined}
              onSubmit={(e) => {
                e.preventDefault();
                void mandarTexto();
              }}
            >
              <label className={s.redondo} aria-label="Enviar foto o documento">
                <Paperclip size={20} aria-hidden="true" />
                <input
                  type="file"
                  accept={ACEPTA}
                  onChange={(e) => {
                    void adjuntar(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
              </label>
              {texto.trim() ? null : (
                <label className={s.redondo} aria-label="Tomar una foto">
                  <Camera size={20} aria-hidden="true" />
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={(e) => {
                      void adjuntar(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                </label>
              )}
              <textarea
                rows={1}
                value={texto}
                maxLength={2000}
                placeholder={nota ? 'Solo la ve el equipo' : 'Escribe un mensaje'}
                aria-label="Mensaje"
                onChange={(e) => {
                  setTexto(e.target.value);
                  e.target.style.height = 'auto';
                  e.target.style.height = `${Math.min(120, e.target.scrollHeight)}px`;
                }}
                onKeyDown={(e) => {
                  if (
                    e.key === 'Enter' &&
                    !e.shiftKey &&
                    window.matchMedia('(pointer: fine)').matches
                  ) {
                    e.preventDefault();
                    void mandarTexto();
                  }
                }}
              />
              {texto.trim() || mandando ? (
                <button type="submit" aria-label="Enviar" className={s.enviar} disabled={mandando}>
                  {mandando ? (
                    <LoaderCircle size={19} className={s.gira} />
                  ) : (
                    <SendHorizontal size={19} />
                  )}
                </button>
              ) : (
                <button
                  type="button"
                  aria-label="Grabar nota de voz"
                  className={s.enviar}
                  onClick={() => void empezar()}
                >
                  <Mic size={20} />
                </button>
              )}
            </form>
          )}
        </footer>
      ) : null}
      {alerta ? (
        <div className={s.velo} role="alertdialog" aria-modal="true" aria-labelledby="bloqueo">
          <div className={s.alerta}>
            <i aria-hidden="true">
              <ShieldAlert size={30} />
            </i>
            <h2 id="bloqueo">Este mensaje no se envió</h2>
            <p>{alerta.texto}</p>
            {alerta.motivo !== 'trato' && hilo && llamar && d ? (
              <button
                type="button"
                data-principal
                onClick={() => {
                  setAlerta(null);
                  llamar(hilo, d.con.nombre);
                }}
              >
                <Phone size={18} aria-hidden="true" /> Llamar por Domix
              </button>
            ) : null}
            <button type="button" autoFocus onClick={() => setAlerta(null)}>
              Cambiar el mensaje
            </button>
          </div>
        </div>
      ) : null}
      {grande ? (
        <button
          type="button"
          className={s.visor}
          aria-label="Cerrar foto"
          onClick={() => setGrande(null)}
        >
          <img src={grande} alt="Foto del chat" />
          <X size={24} />
        </button>
      ) : null}
    </section>
  );
  // Fuera del marco de la página, para que la barra de escribir siempre quede a la vista.
  return alto ? nodo : createPortal(nodo, document.body);
}
