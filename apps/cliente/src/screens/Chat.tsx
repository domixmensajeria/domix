import { chatEnviar, chatListar, trackServiceRequest } from '@domix/api';
import { useDomixFeedback } from '@domix/ui';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link as RouterLink, useParams } from 'react-router';
import { ArrowLeft, Send } from 'lucide-react';
import { useClientSession } from '../lib/ClientSessionProvider';
import { Ajustes } from '../lib/Ajustes';
import styles from './Chat.module.css';

interface Mensaje {
  id: number;
  rol: string;
  texto: string | null;
  audio: boolean;
  creado_at: string;
}

interface Listado {
  ok: boolean;
  rol?: string;
  abierto?: boolean;
  mensajes?: Mensaje[];
  error?: string;
}

const RAPIDOS = ['Ya voy bajando', 'Estoy en la puerta', 'Llámame, por favor'];

const hora = (iso: string) =>
  new Date(iso).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });

export function Chat() {
  const { openModal, toast } = useDomixFeedback();
  const { code = '' } = useParams();
  const { phone, deviceToken } = useClientSession();
  const [mensajes, setMensajes] = useState<Mensaje[]>([]);
  const [rol, setRol] = useState('cliente');
  const [abierto, setAbierto] = useState(true);
  const [autorizado, setAutorizado] = useState(true);
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [conductor, setConductor] = useState<{ nombre: string | null; tel: string | null }>({
    nombre: null,
    tel: null,
  });
  const ultimo = useRef(0);
  const fin = useRef<HTMLDivElement | null>(null);

  const refrescar = useCallback(async () => {
    if (!code) return;
    const { data } = await chatListar(code, phone, deviceToken, String(ultimo.current));
    const r = data as Listado | null;
    if (!r) return;
    if (!r.ok) {
      setAutorizado(false);
      return;
    }
    setAutorizado(true);
    if (r.rol) setRol(r.rol);
    setAbierto(r.abierto !== false);
    if (r.mensajes?.length) {
      ultimo.current = Math.max(ultimo.current, ...r.mensajes.map((m) => m.id));
      setMensajes((prev) => [
        ...prev,
        ...r.mensajes!.filter((m) => !prev.some((p) => p.id === m.id)),
      ]);
    }
  }, [code, phone, deviceToken]);

  useEffect(() => {
    void refrescar();
    const t = window.setInterval(() => void refrescar(), 5000);
    return () => window.clearInterval(t);
  }, [refrescar]);

  useEffect(() => {
    void trackServiceRequest(code).then(({ data }) => {
      const f = (Array.isArray(data) ? data[0] : data) as
        { courier_name?: string | null; courier_phone?: string | null } | undefined;
      if (f) setConductor({ nombre: f.courier_name ?? null, tel: f.courier_phone ?? null });
    });
  }, [code]);

  useEffect(() => {
    fin.current?.scrollIntoView({ block: 'end' });
  }, [mensajes.length]);

  const enviar = async (t: string) => {
    const limpio = t.trim();
    if (!limpio || enviando) return;
    setEnviando(true);
    const { data, error } = await chatEnviar({
      p_codigo: code,
      p_phone: phone,
      p_token: deviceToken,
      p_texto: limpio,
    });
    setEnviando(false);
    const r = data as { ok?: boolean; error?: string } | null;
    if (error || !r?.ok) {
      const motivo: Record<string, string> = {
        chat_cerrado: 'El chat se cerró porque el pedido terminó.',
        demasiados: 'Vas muy rápido, espera unos segundos.',
        no_autorizado: 'No pudimos validar tu pedido. Verifica tu celular.',
      };
      toast(motivo[r?.error ?? ''] ?? 'No se pudo enviar el mensaje.', 'warn');
      return;
    }
    setTexto('');
    await refrescar();
  };

  const llamar = () => {
    if (!conductor.tel) return;
    openModal({
      badge: 'Llamada directa',
      title: `Llamar a ${conductor.nombre ?? 'tu domiciliario'}`,
      summaryRows: [
        { label: 'Domiciliario', value: conductor.nombre ?? '—' },
        { label: 'Celular', value: conductor.tel },
      ],
      confirmLabel: 'Marcar ahora',
      onConfirm: () => {
        window.location.href = `tel:+57${conductor.tel!.replace(/\D/g, '').slice(-10)}`;
      },
    });
  };

  const nombre = conductor.nombre ?? 'tu domiciliario';
  return (
    <>
      <div className={styles.s1}>
        <header className={styles.s2}>
          <RouterLink
            to={`/seguimiento/${encodeURIComponent(code)}`}
            aria-label="Volver"
            className={styles.s3}
          >
            <ArrowLeft size={19} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
          </RouterLink>
          <div className={styles.s4}>
            <div className={styles.s5}>{conductor.nombre ?? 'Chat del pedido'}</div>
            <div className={styles.s6}>
              <span className={styles.s7}></span>
              {code}
            </div>
          </div>
          <Ajustes movil />
          {conductor.tel ? (
            <button type="button" onClick={llamar} aria-label="Llamar" className={styles.s8}>
              <svg
                aria-hidden="true"
                width="19"
                height="19"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={styles.s9}
              >
                <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z"></path>
              </svg>
            </button>
          ) : (
            <span style={{ width: 44 }} />
          )}
        </header>
        <div className={styles.s10}>
          {!autorizado ? (
            <p style={{ color: 'var(--dx-suave)', padding: 16 }}>
              No pudimos abrir el chat de este pedido. Verifica tu celular o revisa el código.
            </p>
          ) : null}
          {autorizado && mensajes.length === 0 ? (
            <p style={{ color: 'var(--dx-suave)', padding: 16 }}>
              Aquí hablas con {nombre}. Cuéntale cómo llegar o si necesitas algo.
            </p>
          ) : null}
          {mensajes.map((m) => {
            const mio = m.rol === rol;
            return (
              <div key={m.id} className={mio ? styles.s14 : styles.s11}>
                <div className={mio ? styles.s15 : styles.s12}>
                  {m.texto ??
                    (m.audio ? '🎙️ Nota de voz (escúchala desde la app del domiciliario)' : '')}
                  <div className={styles.s13}>{hora(m.creado_at)}</div>
                </div>
              </div>
            );
          })}
          <div ref={fin} />
        </div>
        <div className={styles.s46}>
          {abierto ? (
            <div className={styles.s47}>
              {RAPIDOS.map((q) => (
                <button key={q} type="button" onClick={() => void enviar(q)} className={styles.s48}>
                  {q}
                </button>
              ))}
            </div>
          ) : (
            <p style={{ margin: '0 0 8px', fontSize: 13, color: 'var(--dx-suave)' }}>
              El chat se cerró porque el pedido terminó.
            </p>
          )}
          <div className={styles.s49}>
            <label className={styles.s50}>
              <input
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void enviar(texto);
                  }
                }}
                disabled={!abierto}
                maxLength={600}
                placeholder={`Escríbele a ${nombre}`}
                aria-label="Mensaje"
                className={styles.s51}
              />
            </label>
            <button
              type="button"
              onClick={() => void enviar(texto)}
              disabled={!abierto || enviando || !texto.trim()}
              aria-label="Enviar mensaje"
              className={styles.s53}
              style={{ opacity: !texto.trim() ? 0.5 : 1 }}
            >
              <Send size={20} strokeWidth={1.7} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
