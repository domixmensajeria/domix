import {
  ArrowLeft,
  ArrowRight,
  Bug,
  CarFront,
  ChevronRight,
  CircleHelp,
  Package,
  Paperclip,
  Plus,
  UserRound,
  Wallet,
  X,
} from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { ACEPTA, prepararArchivo, type ArchivoListo } from './archivos';
import s from './Soporte.module.css';
import { sonar } from './sonidos';

export interface CasoSoporte {
  codigo: string;
  asunto: string;
  categoria: string;
  estado: string;
  actualizado_at: string;
  nuevos: number;
}
export const CATEGORIAS = [
  { id: 'pedido', nombre: 'Un pedido', I: Package },
  { id: 'viaje', nombre: 'Un viaje a Cali', I: CarFront },
  { id: 'pago', nombre: 'Un pago', I: Wallet },
  { id: 'cuenta', nombre: 'Mi cuenta', I: UserRound },
  { id: 'app', nombre: 'La app falla', I: Bug },
  { id: 'otro', nombre: 'Otra cosa', I: CircleHelp },
] as const;
export const ESTADO_CASO: Record<string, string> = {
  nuevo: 'Recibido',
  en_proceso: 'En proceso',
  esperando: 'Te respondimos',
  resuelto: 'Resuelto',
};

/** Ayuda de Domix: casos abiertos y uno nuevo en tres pasos. Se usa igual en clientes y conductores. */
export function Soporte({
  casos,
  persona,
  extra,
  onAbrir,
  onCrear,
  onVolver,
}: {
  casos: CasoSoporte[] | null;
  /** Nombre y celular, si la app todavía no los conoce. */
  persona: { nombre: string; telefono: string } | null;
  extra?: ReactNode;
  onAbrir: (codigo: string) => void;
  /** Devuelve el motivo si no se pudo. */
  onCrear: (c: {
    categoria: string;
    texto: string;
    referencia: string;
    nombre: string;
    telefono: string;
    archivo: ArchivoListo | null;
  }) => Promise<string | null>;
  onVolver: () => void;
}) {
  const [paso, setPaso] = useState<0 | 1 | 2 | 3>(0);
  const [categoria, setCategoria] = useState('');
  const [texto, setTexto] = useState('');
  const [referencia, setReferencia] = useState('');
  const [nombre, setNombre] = useState(persona?.nombre ?? '');
  const [telefono, setTelefono] = useState(persona?.telefono ?? '');
  const [archivo, setArchivo] = useState<ArchivoListo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const pideDatos = persona !== null;
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [paso]);

  const crear = async () => {
    setEnviando(true);
    setError(null);
    const e = await onCrear({ categoria, texto, referencia, nombre, telefono, archivo });
    setEnviando(false);
    if (e) setError(e);
    else sonar('listo');
  };
  const seguir = () => {
    setError(null);
    if (paso === 2) {
      if (texto.trim().length < 5) return setError('Cuéntanos qué pasó.');
      if (pideDatos) return setPaso(3);
      return void crear();
    }
    if (nombre.trim().length < 2 || telefono.replace(/\D/g, '').length < 10)
      return setError('Escribe tu nombre y tu celular.');
    void crear();
  };
  const volver = () => (paso === 0 ? onVolver() : setPaso((paso - 1) as 0 | 1 | 2));

  return (
    <div className={s.pagina}>
      <header>
        <button type="button" aria-label="Volver" onClick={volver}>
          <ArrowLeft size={19} />
        </button>
        {paso ? (
          <ol aria-label={`Paso ${paso} de ${pideDatos ? 3 : 2}`}>
            {Array.from({ length: pideDatos ? 3 : 2 }, (_, i) => (
              <li key={i} data-hecho={i < paso || undefined} />
            ))}
          </ol>
        ) : (
          <span />
        )}
        {extra}
      </header>
      {paso === 0 ? (
        <>
          <h1>¿En qué te ayudamos?</h1>
          <button type="button" className={s.nuevo} onClick={() => setPaso(1)}>
            <span>
              <b>Escribir a soporte</b>
              <small>Texto, foto o nota de voz</small>
            </span>
            <Plus size={22} />
          </button>
          {casos?.length ? (
            <section>
              <h2>Tus casos</h2>
              {casos.map((c) => (
                <button
                  key={c.codigo}
                  type="button"
                  className={s.caso}
                  onClick={() => onAbrir(c.codigo)}
                >
                  <span>
                    <b translate="no">{c.asunto}</b>
                    <small>
                      {c.codigo}, {ESTADO_CASO[c.estado] ?? c.estado}
                    </small>
                  </span>
                  {c.nuevos ? <i>{c.nuevos}</i> : null}
                  <ChevronRight size={18} />
                </button>
              ))}
            </section>
          ) : null}
        </>
      ) : paso === 1 ? (
        <>
          <h1>¿Sobre qué es?</h1>
          <div className={s.categorias}>
            {CATEGORIAS.map(({ id, nombre: n, I }) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  sonar('toque');
                  setCategoria(id);
                  setPaso(2);
                }}
              >
                <I size={24} strokeWidth={1.7} aria-hidden="true" />
                <b>{n}</b>
              </button>
            ))}
          </div>
        </>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            seguir();
          }}
        >
          {paso === 2 ? (
            <>
              <h1>Cuéntanos qué pasó</h1>
              <label className={s.campo}>
                <span>Tu mensaje</span>
                <textarea
                  rows={5}
                  autoFocus
                  value={texto}
                  maxLength={2000}
                  onChange={(e) => setTexto(e.target.value)}
                />
              </label>
              {categoria === 'pedido' || categoria === 'viaje' || categoria === 'pago' ? (
                <label className={s.campo}>
                  <span>Código del pedido o tiquete (opcional)</span>
                  <input
                    value={referencia}
                    maxLength={40}
                    onChange={(e) => setReferencia(e.target.value)}
                  />
                </label>
              ) : null}
              {archivo ? (
                <button type="button" className={s.adjunto} onClick={() => setArchivo(null)}>
                  <Paperclip size={17} /> {archivo.nombre} <X size={16} aria-label="Quitar" />
                </button>
              ) : (
                <label className={s.adjunto}>
                  <Paperclip size={17} aria-hidden="true" /> Agregar foto o documento
                  <input
                    type="file"
                    accept={ACEPTA}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f)
                        void prepararArchivo(f).then(setArchivo, (x: Error) => setError(x.message));
                    }}
                  />
                </label>
              )}
            </>
          ) : (
            <>
              <h1>¿Cómo te respondemos?</h1>
              <label className={s.campo}>
                <span>Tu nombre</span>
                <input
                  value={nombre}
                  autoComplete="name"
                  onChange={(e) => setNombre(e.target.value)}
                />
              </label>
              <label className={s.campo}>
                <span>Tu celular</span>
                <input
                  value={telefono}
                  inputMode="tel"
                  autoComplete="tel"
                  onChange={(e) => setTelefono(e.target.value)}
                />
              </label>
            </>
          )}
          {error ? (
            <p role="alert" className={s.error}>
              {error}
            </p>
          ) : null}
          <button type="submit" className={s.enviar} disabled={enviando}>
            {enviando ? 'Enviando…' : paso === 2 && pideDatos ? 'Continuar' : 'Enviar'}
            <ArrowRight size={18} aria-hidden="true" />
          </button>
        </form>
      )}
    </div>
  );
}
