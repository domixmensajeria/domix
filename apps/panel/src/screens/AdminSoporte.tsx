import {
  hiloArchivo,
  hiloEnviar,
  hiloListar,
  soporteMover,
  soporteTablero,
  type CasoTablero,
  type EstadoCaso,
} from '@domix/api/hilos';
import { escucharVivo } from '@domix/api/vivo';
import { useDomixFeedback } from '@domix/ui';
import { Chat, type PuertoChat } from '@domix/ui/chat';
import { Flag, Search, UserCheck, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import s from './AdminSoporte.module.css';

const COLUMNAS: { id: EstadoCaso; n: string; color: string }[] = [
  { id: 'nuevo', n: 'Nuevos', color: '#f0a26b' },
  { id: 'en_proceso', n: 'En proceso', color: '#7cc243' },
  { id: 'esperando', n: 'Esperan respuesta', color: '#e9c46a' },
  { id: 'resuelto', n: 'Resueltos', color: '#a3a3a6' },
];
const AUTOR = {
  cliente: 'Cliente',
  repartidor: 'Repartidor',
  conductor: 'Conductor',
  empresa: 'Empresa',
};
const CATEGORIA: Record<string, string> = {
  pedido: 'Pedido',
  viaje: 'Viaje a Cali',
  pago: 'Pago',
  cuenta: 'Cuenta',
  app: 'App',
  otro: 'Otro',
};
const RAPIDAS = ['Hola, ya lo revisamos', '¿Nos envías una foto?', 'Listo, quedó resuelto'];
const FILTROS = ['todos', 'cliente', 'repartidor', 'conductor', 'empresa'] as const;

const hace = (iso: string) => {
  const m = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000));
  return m < 1
    ? 'ahora'
    : m < 60
      ? `${m} min`
      : m < 1440
        ? `${Math.floor(m / 60)} h`
        : `${Math.floor(m / 1440)} d`;
};

/** Conversación del equipo con cualquier persona: un caso, un pedido o un viaje. */
export function ChatEquipo({
  hilo,
  onVolver,
  alto,
  rapidas = RAPIDAS,
}: {
  hilo: string;
  onVolver?: () => void;
  alto?: 'contenedor';
  rapidas?: string[];
}) {
  const puerto = useMemo<PuertoChat>(
    () => ({
      listar: (desde) => hiloListar(hilo, {}, desde),
      enviar: (m) => hiloEnviar(hilo, {}, m),
      archivo: (id) => hiloArchivo(hilo, id),
      escuchar: (f) => escucharVivo([`hilo:${hilo.slice(2)}`], f),
    }),
    [hilo],
  );
  return (
    <Chat
      key={hilo}
      puerto={puerto}
      hilo={hilo}
      rapidas={rapidas}
      notas={hilo.startsWith('S:')}
      {...(onVolver ? { onVolver } : {})}
      {...(alto ? { alto } : {})}
    />
  );
}

/** Página completa del chat de un pedido o un viaje. */
export function AdminChat() {
  const { hilo = '' } = useParams();
  const navigate = useNavigate();
  return (
    <div className={s.solo}>
      <ChatEquipo
        hilo={hilo}
        alto="contenedor"
        rapidas={[]}
        onVolver={() => (window.history.length > 1 ? navigate(-1) : navigate('/pedidos'))}
      />
    </div>
  );
}

/** Casos de soporte en tablero: se arrastran entre columnas y se responden al lado. */
export function AdminSoporte() {
  const { codigo } = useParams();
  const navigate = useNavigate();
  const { toast } = useDomixFeedback();
  const [casos, setCasos] = useState<CasoTablero[] | null>(null);
  const [busca, setBusca] = useState('');
  const [quien, setQuien] = useState<(typeof FILTROS)[number]>('todos');
  const [sobre, setSobre] = useState<EstadoCaso | null>(null);
  const llevando = useRef<string | null>(null);

  const cargar = useCallback(async () => {
    const { data, error } = await soporteTablero();
    if (Array.isArray(data)) setCasos(data);
    else if (error) setCasos((v) => v ?? []);
  }, []);
  useEffect(() => {
    const t0 = window.setTimeout(() => void cargar(), 0);
    const t = window.setInterval(() => void cargar(), 15000);
    const callar = escucharVivo(['panel'], () => void cargar());
    return () => {
      window.clearTimeout(t0);
      window.clearInterval(t);
      callar();
    };
  }, [cargar]);

  const cambiar = async (c: string, cambio: Parameters<typeof soporteMover>[1]) => {
    const antes = casos;
    setCasos(
      (v) =>
        v?.map((k) =>
          k.codigo === c
            ? {
                ...k,
                estado: cambio.estado ?? k.estado,
                orden: cambio.orden ?? k.orden,
                prioridad: cambio.prioridad ?? k.prioridad,
              }
            : k,
        ) ?? v,
    );
    const { data, error } = await soporteMover(c, cambio);
    if (error || !data?.ok) {
      setCasos(antes);
      toast('No se guardó el cambio. Intenta otra vez.', 'warn');
    } else void cargar();
  };

  const q = busca.trim().toLowerCase();
  const visibles = (casos ?? [])
    .filter((k) => quien === 'todos' || k.autor === quien)
    .filter(
      (k) =>
        !q ||
        [k.codigo, k.asunto, k.nombre, k.telefono, k.referencia].some((x) =>
          x?.toLowerCase().includes(q),
        ),
    );
  const de = (e: EstadoCaso) =>
    visibles
      .filter((k) => k.estado === e)
      .sort((a, b) =>
        a.prioridad === b.prioridad ? a.orden - b.orden : a.prioridad === 'alta' ? -1 : 1,
      );
  /** Suelta la tarjeta antes de otra (o al final de la columna). */
  const soltar = (estado: EstadoCaso, antesDe?: string) => {
    const c = llevando.current;
    llevando.current = null;
    setSobre(null);
    if (!c || c === antesDe) return;
    const col = de(estado).filter((k) => k.codigo !== c);
    const i = antesDe ? col.findIndex((k) => k.codigo === antesDe) : col.length;
    const a = col[i - 1]?.orden;
    const b = col[i]?.orden;
    const orden =
      a !== undefined && b !== undefined
        ? (a + b) / 2
        : a !== undefined
          ? a + 1
          : b !== undefined
            ? b - 1
            : 0;
    const yo = casos?.find((k) => k.codigo === c);
    void cambiar(c, yo?.estado === estado ? { orden } : { estado, orden });
  };

  const abierto = casos?.find((k) => k.codigo === codigo);
  return (
    <div role="main" className={s.pagina} data-abierto={codigo ? '' : undefined}>
      <section className={s.izq}>
        <header className={s.cabeza}>
          <h1>Soporte</h1>
          <label>
            <Search size={17} aria-hidden="true" />
            <input
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Nombre, celular o código"
              aria-label="Buscar caso"
            />
          </label>
          <div role="group" aria-label="Quién escribe">
            {FILTROS.map((f) => (
              <button key={f} type="button" aria-pressed={quien === f} onClick={() => setQuien(f)}>
                {f === 'todos' ? 'Todos' : AUTOR[f]}
              </button>
            ))}
          </div>
        </header>
        <div className={s.tablero}>
          {COLUMNAS.map((col) => (
            <section
              key={col.id}
              className={s.columna}
              aria-label={col.n}
              data-sobre={sobre === col.id || undefined}
              onDragOver={(e) => {
                e.preventDefault();
                if (sobre !== col.id) setSobre(col.id);
              }}
              onDrop={() => soltar(col.id)}
            >
              <h2>
                <i style={{ background: col.color }} /> {col.n} <span>{de(col.id).length}</span>
              </h2>
              <div>
                {de(col.id).map((k) => (
                  <button
                    key={k.codigo}
                    type="button"
                    draggable
                    className={s.caso}
                    data-activo={k.codigo === codigo || undefined}
                    onDragStart={(e) => {
                      llevando.current = k.codigo;
                      e.dataTransfer.effectAllowed = 'move';
                      e.dataTransfer.setData('text/plain', k.codigo);
                    }}
                    onDragEnd={() => setSobre(null)}
                    onDrop={(e) => {
                      e.stopPropagation();
                      soltar(col.id, k.codigo);
                    }}
                    onClick={() => navigate(`/soporte/${k.codigo}`)}
                  >
                    <span className={s.arriba}>
                      <em>{CATEGORIA[k.categoria] ?? k.categoria}</em>
                      {k.prioridad === 'alta' ? (
                        <Flag size={14} aria-label="Prioridad alta" />
                      ) : null}
                      <small>{hace(k.actualizado_at)}</small>
                    </span>
                    <b>{k.asunto}</b>
                    {k.ultimo && k.ultimo !== k.asunto ? <p>{k.ultimo}</p> : null}
                    <span className={s.abajo}>
                      <i aria-hidden="true">{k.nombre.slice(0, 1).toUpperCase()}</i>
                      <span>
                        {k.nombre}, {AUTOR[k.autor].toLowerCase()}
                      </span>
                      {k.nuevos ? (
                        <strong aria-label={`${k.nuevos} sin leer`}>{k.nuevos}</strong>
                      ) : null}
                    </span>
                  </button>
                ))}
                {casos && !de(col.id).length ? <p className={s.nada}>Sin casos</p> : null}
              </div>
            </section>
          ))}
        </div>
      </section>
      {codigo ? (
        <section className={s.lado} aria-label="Caso abierto">
          <div className={s.acciones}>
            <div>
              <b>{codigo}</b>
              <span>
                {abierto?.referencia ? `Sobre ${abierto.referencia}. ` : ''}
                {abierto?.responsable
                  ? `Lo atiende ${abierto.responsable}`
                  : 'Nadie lo atiende aún'}
              </span>
            </div>
            <button
              type="button"
              aria-label="Yo lo atiendo"
              title="Yo lo atiendo"
              onClick={() => void cambiar(codigo, { tomar: true })}
            >
              <UserCheck size={18} />
            </button>
            <button
              type="button"
              aria-label="Prioridad alta"
              title="Prioridad alta"
              aria-pressed={abierto?.prioridad === 'alta'}
              onClick={() =>
                void cambiar(codigo, {
                  prioridad: abierto?.prioridad === 'alta' ? 'normal' : 'alta',
                })
              }
            >
              <Flag size={18} />
            </button>
            <button type="button" aria-label="Cerrar" onClick={() => navigate('/soporte')}>
              <X size={19} />
            </button>
          </div>
          <div className={s.estados} role="group" aria-label="Estado del caso">
            {COLUMNAS.map((col) => (
              <button
                key={col.id}
                type="button"
                aria-pressed={abierto?.estado === col.id}
                onClick={() =>
                  abierto?.estado !== col.id && void cambiar(codigo, { estado: col.id })
                }
              >
                {col.id === 'esperando'
                  ? 'Esperando'
                  : col.id === 'nuevo'
                    ? 'Nuevo'
                    : col.id === 'resuelto'
                      ? 'Resuelto'
                      : col.n}
              </button>
            ))}
          </div>
          <div className={s.chat}>
            <ChatEquipo hilo={`S:${codigo}`} alto="contenedor" />
          </div>
        </section>
      ) : null}
    </div>
  );
}
