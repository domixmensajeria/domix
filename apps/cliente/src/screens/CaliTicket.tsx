import { ActivarAvisos } from '../lib/pedidoActivo';
import {
  caliCancelar,
  caliTicket,
  iniciarPagoCaliWompi,
  wompiReconciliarTransaccion,
} from '@domix/api';
import { copFormatter, liquidacionPuestoCali, normTel, telefonoValido } from '@domix/core';
import { useDomixFeedback } from '@domix/ui';
import { useEffect, useState, type FormEvent } from 'react';
import { Link as RouterLink, useNavigate, useSearchParams } from 'react-router';
import { ArrowLeft, CheckCircle2, Clock3, MapPin, Share2 } from 'lucide-react';
import { PaseAbordar } from '../lib/PaseAbordar';
import { useClientSession } from '../lib/ClientSessionProvider';
import {
  borrarTicketCali,
  guardarTicketCali,
  horaCorta,
  leerTicketCali,
  type TicketCali,
} from '../lib/cali';
import styles from './CaliTicket.module.css';
import { VerificarCuenta } from '../lib/VerificarCuenta';

type EstadoPago = 'revisando' | 'listo' | 'saldo' | 'rechazado' | 'demora' | null;

const MENSAJE: Record<Exclude<EstadoPago, null>, [string, string]> = {
  revisando: ['Confirmando tu pago', 'Estamos validando con la pasarela de pagos. No cierres esta pantalla.'],
  listo: ['¡Puesto confirmado!', 'Recibimos tu abono (30%). El 70% lo pagas al subir con tu PIN.'],
  saldo: [
    'Tu abono quedó en tu Saldo Domix',
    'El puesto se ocupó antes de que entrara el pago. Elige otro y usa tu saldo.',
  ],
  rechazado: ['El pago no pasó', 'Tu banco no lo aprobó. Puedes intentarlo con otro medio.'],
  demora: [
    'Tu pago sigue en validación',
    'Cuando tu banco lo apruebe, el puesto se confirma solo.',
  ],
};

const ETAPAS = ['Apartado', 'Confirmado', 'A bordo', 'En ruta', 'Llegaste'];
const etapa = (t: TicketCali) => {
  if (t.estado_salida === 'completada') return 4;
  if (t.estado_salida === 'en_ruta') return 3;
  if (t.estado === 'abordado') return 2;
  return t.estado === 'confirmada' ? 1 : 0;
};

export function CaliTicket() {
  const { openModal, toast } = useDomixFeedback();
  const navigate = useNavigate();
  const { phone } = useClientSession();
  const [params, setParams] = useSearchParams();
  const pedido = params.get('codigo');
  const [ticket, setTicket] = useState<TicketCali | null>(() => {
    const t = leerTicketCali();
    return pedido && t?.codigo !== pedido ? null : t;
  });
  const [codigo, setCodigo] = useState(pedido ?? '');
  const [tel, setTel] = useState('');
  const [buscando, setBuscando] = useState(false);

  const viaje = params.get('viaje');
  const [pago, setPago] = useState<EstadoPago>(viaje ? 'revisando' : null);
  const [abriendo, setAbriendo] = useState(false);
  const celular = normTel(
    phone ??
      (typeof window === 'undefined' ? '' : (localStorage.getItem('domix_cliente_phone') ?? '')),
  );

  // Al volver de Wompi se confirma el pago y luego se lee el estado real del ticket.
  useEffect(() => {
    let vivo = true;
    const refrescar = async () => {
      const t = leerTicketCali();
      if (!t || (pedido && t.codigo !== pedido) || !telefonoValido(celular)) return;
      const { data } = await caliTicket(t.codigo, celular);
      const r = data as (Partial<TicketCali> & { ok?: boolean }) | null;
      if (vivo && r?.codigo) {
        const nuevo = { ...(t.codigo === r.codigo ? t : {}), ...r } as TicketCali;
        guardarTicketCali(nuevo);
        setTicket(nuevo);
      }
    };
    const confirmar = async (referencia: string) => {
      for (let i = 0; i < 10 && vivo; i++) {
        const { data } = await wompiReconciliarTransaccion(referencia);
        const r = data as {
          ok: boolean;
          estado?: string;
          resultado?: { a_saldo?: boolean };
        } | null;
        if (r?.estado === 'APPROVED' && r.ok) {
          await refrescar();
          if (vivo) setPago(r.resultado?.a_saldo ? 'saldo' : 'listo');
          return;
        }
        if (r?.estado && ['DECLINED', 'VOIDED', 'ERROR'].includes(r.estado)) {
          if (vivo) setPago('rechazado');
          return;
        }
        await new Promise((fin) => window.setTimeout(fin, 3000));
      }
      if (vivo) setPago('demora');
    };
    void refrescar();
    if (viaje) void confirmar(viaje);
    return () => {
      vivo = false;
    };
  }, [celular, viaje, pedido]);

  const pagarAbono = async () => {
    if (!ticket || abriendo) return;
    setAbriendo(true);
    const { data, error } = await iniciarPagoCaliWompi(ticket.codigo, celular);
    if (data?.url) {
      window.location.assign(data.url);
      return;
    }
    setAbriendo(false);
    toast(error?.message ?? 'No pudimos abrir el pago. Intenta de nuevo.', 'warn');
  };

  const buscar = async (e: FormEvent) => {
    e.preventDefault();
    setBuscando(true);
    const { data } = await caliTicket(codigo.trim(), normTel(tel));
    setBuscando(false);
    const r = data as (Partial<TicketCali> & { ok?: boolean }) | null;
    if (!r?.codigo) {
      toast('No encontramos ese ticket. Revisa el código y el celular.', 'warn');
      return;
    }
    localStorage.setItem('domix_cliente_phone', normTel(tel));
    guardarTicketCali(r as TicketCali);
    setTicket(r as TicketCali);
  };

  const handleShare = async () => {
    if (!ticket) return;
    const shareText = `Ticket Domix Cali ${ticket.codigo} · Salida ${horaCorta(ticket.hora)} · Puesto ${ticket.puesto}.`;
    if (navigator.share) {
      await navigator
        .share({ title: 'Mi pasaje Domix Cali', text: shareText })
        .catch(() => undefined);
    } else if (navigator.clipboard) {
      await navigator.clipboard.writeText(shareText).catch(() => undefined);
      toast('Datos del ticket copiados.', 'success');
    }
  };

  const handleCancel = () => {
    if (!ticket) return;
    openModal({
      badge: `Reserva ${ticket.codigo}`,
      title: '¿Cancelar reserva de puesto?',
      subtitle:
        Number(ticket.abono_pagado ?? 0) > 0
          ? `Se libera tu puesto. Escríbenos por WhatsApp para acordar qué pasa con tu abono de ${copFormatter(Number(ticket.abono_pagado))}.`
          : 'Se libera tu puesto. Solo puedes cancelar mientras la salida no haya partido.',
      danger: true,
      confirmLabel: 'Sí, cancelar reserva',
      onConfirm: async () => {
        const { data, error } = await caliCancelar(ticket.codigo, celular || normTel(tel));
        const r = data as { ok?: boolean; error?: string } | null;
        if (error || r?.ok === false) {
          throw new Error(r?.error ?? error?.message ?? 'No se pudo cancelar la reserva.');
        }
        borrarTicketCali();
        setTicket(null);
        toast('Reserva cancelada.', 'info');
        navigate('/cali');
      },
    });
  };

  if (!ticket) {
    return (
      <div className={styles.s1}>
        <div className={styles.s2}>
          <RouterLink to="/cali" aria-label="Volver" className={styles.s3}>
            <ArrowLeft size={19} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
          </RouterLink>
        </div>
        <form
          onSubmit={(e) => void buscar(e)}
          style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: 24, color: '#fff' }}
        >
          <h1 style={{ margin: 0, fontSize: 26 }}>Busca tu ticket</h1>
          <p style={{ margin: 0, color: '#AEBCCB' }}>
            Escribe el código de tu reserva y el celular con el que apartaste.
          </p>
          <input
            value={codigo}
            onChange={(e) => setCodigo(e.target.value.toUpperCase())}
            placeholder="DX-A1B2C"
            required
            style={campo}
          />
          <input
            value={tel}
            onChange={(e) => setTel(e.target.value)}
            placeholder="Celular"
            inputMode="tel"
            required
            style={campo}
          />
          <button
            type="submit"
            disabled={buscando}
            style={{ ...campo, background: '#EBD9BC', fontWeight: 700, cursor: 'pointer' }}
          >
            {buscando ? 'Buscando…' : 'Ver mi ticket'}
          </button>
          <RouterLink to="/cali" style={{ color: '#EBD9BC', fontWeight: 700 }}>
            Reservar un puesto
          </RouterLink>
        </form>
      </div>
    );
  }
  const faltaAbono =
    ticket.estado === 'por_verificar' &&
    ticket.metodo_pago === 'wompi' &&
    Number(ticket.abono_pagado ?? 0) === 0;
  const abono = liquidacionPuestoCali(ticket.precio).abono30;
  const lugar = `${ticket.punto_encuentro ?? ''} ${ticket.origen}`.trim();
  return (
    <div className={styles.s1} style={{ paddingBottom: 32 }}>
      <div className={styles.s2}>
        <RouterLink to="/cali" aria-label="Volver" className={styles.s3}>
          <ArrowLeft size={19} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
        </RouterLink>
        <button type="button" onClick={handleShare} className={styles.s4}>
          <Share2 size={17} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
          Compartir
        </button>
      </div>
      {pago ? (
        <div className={styles.pago} data-tono={pago} role="status">
          {pago === 'listo' ? (
            <CheckCircle2 size={22} aria-hidden="true" />
          ) : (
            <Clock3 size={22} aria-hidden="true" />
          )}
          <div>
            <b>{MENSAJE[pago][0]}</b>
            <p>{MENSAJE[pago][1]}</p>
          </div>
          {pago !== 'revisando' ? (
            <button
              type="button"
              onClick={() => {
                setPago(null);
                setParams({}, { replace: true });
              }}
            >
              Cerrar
            </button>
          ) : null}
        </div>
      ) : null}
      {faltaAbono && pago !== 'revisando' && pago !== 'demora' ? (
        <div className={styles.abono}>
          <div>
            <b>Te falta el abono</b>
            <p>Guardamos el puesto {ticket.puesto} durante 30 minutos.</p>
          </div>
          <button type="button" onClick={() => void pagarAbono()} disabled={abriendo}>
            {abriendo ? 'Abriendo pago seguro…' : `Pagar ${copFormatter(abono)}`}
          </button>
        </div>
      ) : null}
      {ticket.estado !== 'cancelada' ? (
        <ol className={styles.viaje} aria-label="Estado de tu viaje">
          {ETAPAS.map((e, i) => (
            <li key={e} data-hecho={i <= etapa(ticket)} data-actual={i === etapa(ticket)}>
              {e}
            </li>
          ))}
        </ol>
      ) : null}
      <PaseAbordar ticket={ticket} />
      <ActivarAvisos codigo={ticket.codigo} className={styles.avisar} />
      <VerificarCuenta volver="/cali/ticket" />
      <div className={styles.s31}>
        <a
          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(lugar)}`}
          target="_blank"
          rel="noreferrer"
          className={styles.s34}
        >
          <MapPin size={18} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
          Cómo llegar
        </a>
      </div>
      <button type="button" onClick={handleCancel} className={styles.s35}>
        Cancelar reserva
      </button>
    </div>
  );
}

const campo = {
  padding: '14px 16px',
  borderRadius: 16,
  border: 0,
  font: 'inherit',
  fontSize: 16,
} as const;
