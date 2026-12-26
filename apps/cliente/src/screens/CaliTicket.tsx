import { ActivarAvisos } from '../lib/pedidoActivo';
import {
  caliCancelar,
  caliCancelarSolicitud,
  caliGuardarEquipaje,
  caliMisTickets,
  caliReservar,
  caliTicket,
  iniciarPagoCaliWompi,
  wompiReconciliarTransaccion,
} from '@domix/api';
import {
  copFormatter,
  liquidacionPuestoCali,
  normTel,
  tallaEquipaje,
  telefonoValido,
} from '@domix/core';
import { medirCompra, sonar, useDomixFeedback } from '@domix/ui';
import { useLlamar } from '@domix/ui/llamada';
import { useEffect, useState, type FormEvent } from 'react';
import { Link as RouterLink, useNavigate, useSearchParams } from 'react-router';
import { ArrowLeft, CheckCircle2, Clock3, MapPin, MessageCircle, Phone } from 'lucide-react';
import { ico_viajes } from '@domix/assets';
import { BarraFlotante } from '../lib/BarraFlotante';
import { PaseAbordar } from '../lib/PaseAbordar';
import { useClientSession } from '../lib/ClientSessionProvider';
import {
  borrarTicketCali,
  guardarTicketCali,
  horaCorta,
  leerTicketCali,
  type TicketCali,
} from '../lib/cali';
import { LogosPago } from '@domix/ui/medios';
import styles from './CaliTicket.module.css';
import { Ajustes } from '../lib/Ajustes';
import { VerificarCuenta } from '../lib/VerificarCuenta';

type EstadoPago = 'revisando' | 'listo' | 'saldo' | 'rechazado' | 'demora' | null;

const MENSAJE: Record<Exclude<EstadoPago, null>, [string, string]> = {
  revisando: ['Confirmando tu pago', 'No cierres esta pantalla.'],
  listo: ['¡Puesto confirmado!', 'Te enviamos el tiquete por WhatsApp.'],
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
  const llamar = useLlamar();
  const navigate = useNavigate();
  const { phone, deviceToken, verified } = useClientSession();
  const [lista, setLista] = useState<TicketCali[]>([]);
  useEffect(() => {
    if (!verified || !phone) return;
    let vivo = true;
    void caliMisTickets(phone, deviceToken).then(({ data }) => {
      if (vivo && Array.isArray(data)) setLista(data as TicketCali[]);
    });
    return () => {
      vivo = false;
    };
  }, [phone, deviceToken, verified]);
  const [params] = useSearchParams();
  const pedido = params.get('codigo');
  const [ticket, setTicket] = useState<TicketCali | null>(() => {
    const t = leerTicketCali();
    return pedido && t?.codigo !== pedido ? null : t;
  });
  // El viaje avanza solo: lo vigila la app y avisa aquí.
  useEffect(() => {
    const alCambiar = (ev: Event) => {
      const r = (ev as CustomEvent<Partial<TicketCali>>).detail;
      setTicket((t) =>
        t && (t.codigo === r.codigo || t.codigo === r.solicitud)
          ? ({ ...t, ...r } as TicketCali)
          : t,
      );
    };
    window.addEventListener('domix-ticket', alCambiar);
    return () => window.removeEventListener('domix-ticket', alCambiar);
  }, []);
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
        const mismo = t.codigo === r.codigo || t.codigo === r.solicitud;
        const nuevo = { ...(mismo ? t : {}), ...r } as TicketCali;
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
          const t = leerTicketCali();
          if (!r.resultado?.a_saldo && t)
            medirCompra(referencia, Number(t.abono_pagado ?? t.abono_sugerido), 'cali');
          if (vivo) {
            setPago(r.resultado?.a_saldo ? 'saldo' : 'listo');
            sonar('listo');
          }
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

  /** Pasa la solicitud a reserva en el carro que tomó el turno y abre el pago. */
  const confirmarSolicitud = async () => {
    if (!ticket?.salida_id || abriendo) return;
    setAbriendo(true);
    const { data, error } = await caliReservar({
      salida_id: ticket.salida_id,
      nombre: ticket.pasajero,
      telefono: celular,
      email: localStorage.getItem('domix_cliente_correo') ?? '',
      puesto: ticket.puesto,
      equipaje: tallaEquipaje(ticket.equipaje_detalle ?? {}),
      metodo_pago: 'wompi',
      precio_visto: String(ticket.precio),
      device_token: deviceToken,
    });
    const r = data as (Partial<TicketCali> & { error?: string }) | null;
    if (error || !r?.codigo) {
      setAbriendo(false);
      toast(r?.error ?? error?.message ?? 'No pudimos apartar el puesto.', 'warn');
      return;
    }
    await caliGuardarEquipaje({
      p_codigo: r.codigo,
      p_telefono: celular,
      p_detalle: ticket.equipaje_detalle ?? {},
      p_nota: ticket.nota ?? '',
    });
    const nuevo = { ...ticket, ...r, solicitud: ticket.codigo } as TicketCali;
    guardarTicketCali(nuevo);
    setTicket(nuevo);
    const cobro = await iniciarPagoCaliWompi(r.codigo, celular);
    if (cobro.data?.url) return void window.location.assign(cobro.data.url);
    setAbriendo(false);
    toast('Tu puesto quedó apartado 30 minutos. Toca «Pagar abono».', 'warn');
  };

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

  const handleCancel = () => {
    if (!ticket) return;
    openModal({
      badge: `Reserva ${ticket.codigo}`,
      title: '¿Cancelar reserva de puesto?',
      subtitle:
        Number(ticket.abono_pagado ?? 0) > 0
          ? `Se libera tu puesto y te devolvemos los ${copFormatter(Number(ticket.abono_pagado))} del abono en máximo 15 días. Escríbenos por WhatsApp con tu código para elegir cómo recibirlos.`
          : 'Se libera tu puesto. Solo puedes cancelar mientras la salida no haya partido.',
      danger: true,
      confirmLabel: 'Sí, cancelar reserva',
      onConfirm: async () => {
        const { data, error } = await (ticket.codigo.startsWith('AV-')
          ? caliCancelarSolicitud(ticket.codigo, celular || normTel(tel))
          : caliCancelar(ticket.codigo, celular || normTel(tel)));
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

  const cabeza = (
    <header className={styles.cabeza}>
      <RouterLink to="/cali" aria-label="Volver">
        <ArrowLeft size={19} aria-hidden="true" />
      </RouterLink>
      <h1>{ticket ? 'Tu pase' : 'Mis tiquetes'}</h1>
      <Ajustes movil />
    </header>
  );

  if (!ticket)
    return (
      <div className={styles.pantalla}>
        {cabeza}
        {lista.length ? (
          <div className={styles.lista}>
            {lista.map((t) => (
              <button
                key={t.codigo}
                type="button"
                onClick={() => {
                  guardarTicketCali(t);
                  setTicket(t);
                }}
              >
                <img src={ico_viajes} alt="" />
                <span>
                  <b>A {t.destino}</b>
                  <small>
                    {new Date(t.hora).toLocaleDateString('es-CO', {
                      weekday: 'short',
                      day: 'numeric',
                      month: 'short',
                    })}
                    , {horaCorta(t.hora)}
                  </small>
                </span>
                <em>Puesto {t.puesto}</em>
              </button>
            ))}
          </div>
        ) : null}
        <form onSubmit={(e) => void buscar(e)} className={styles.buscar}>
          <img src={ico_viajes} alt="" />
          <p>Búscalo con tu código y el celular con el que lo compraste.</p>
          <input
            value={codigo}
            onChange={(e) => setCodigo(e.target.value.toUpperCase())}
            placeholder="DX-A1B2C o AV-…"
            aria-label="Código del tiquete"
            required
          />
          <input
            value={tel}
            onChange={(e) => setTel(e.target.value)}
            placeholder="Tu celular"
            aria-label="Tu celular"
            inputMode="tel"
            required
          />
          <button type="submit" disabled={buscando}>
            {buscando ? 'Buscando…' : 'Ver mi tiquete'}
          </button>
        </form>
        <BarraFlotante accion={{ texto: 'Ver salidas', onClick: () => navigate('/cali') }} />
      </div>
    );

  const faltaAbono =
    ticket.estado === 'por_verificar' &&
    ticket.metodo_pago === 'wompi' &&
    Number(ticket.abono_pagado ?? 0) === 0;
  const abono = liquidacionPuestoCali(ticket.precio).abono30;
  const lugar = `${ticket.punto_encuentro ?? ''} ${ticket.origen}`.trim();
  const solicitud = ticket.estado === 'solicitada';
  const hayCarro = solicitud && Boolean(ticket.salida_id);
  const cerrado = ticket.estado === 'vencida' || ticket.estado === 'cancelada';
  const porPagar = faltaAbono && pago !== 'revisando' && pago !== 'demora';
  const e = etapa(ticket);
  const abrirMapa = () =>
    void window.open(
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(lugar)}`,
      '_blank',
      'noopener',
    );
  return (
    <div className={styles.pantalla}>
      {cabeza}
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
        </div>
      ) : porPagar ? (
        <div className={styles.pago} role="status">
          <Clock3 size={22} aria-hidden="true" />
          <div>
            <b>Falta tu abono</b>
            <p>Guardamos el puesto {ticket.puesto} durante 30 minutos.</p>
            <LogosPago ancho={33} />
          </div>
        </div>
      ) : solicitud ? (
        <div className={styles.pago} data-tono={hayCarro ? 'listo' : undefined} role="status">
          {hayCarro ? (
            <CheckCircle2 size={22} aria-hidden="true" />
          ) : (
            <Clock3 size={22} aria-hidden="true" />
          )}
          <div>
            <b>{hayCarro ? 'Ya hay carro para tu viaje' : 'Tu puesto está pedido'}</b>
            <p>
              {!hayCarro
                ? 'Te escribimos por WhatsApp apenas un conductor tome el turno. Hoy no pagas nada.'
                : ticket.puesto_libre
                  ? 'Paga el abono y tu pase queda confirmado.'
                  : 'Ese puesto se ocupó. Elige otro en el mismo carro.'}
            </p>
          </div>
        </div>
      ) : cerrado ? (
        <div className={styles.pago} data-tono="rechazado" role="status">
          <Clock3 size={22} aria-hidden="true" />
          <div>
            <b>{ticket.estado === 'vencida' ? 'Ese turno ya pasó' : 'Este pase se canceló'}</b>
            <p>Elige otra salida cuando quieras.</p>
          </div>
        </div>
      ) : null}
      {!solicitud && !cerrado && !porPagar ? (
        <ol className={styles.viaje} aria-label={`Estado de tu viaje: ${ETAPAS[e]}`}>
          {ETAPAS.map((t, i) => (
            <li key={t} data-hecho={i < e || undefined} data-ahora={i === e || undefined}>
              {t}
            </li>
          ))}
        </ol>
      ) : null}
      <div className={styles.pase}>
        <PaseAbordar ticket={ticket} />
      </div>
      {e < 2 && !porPagar && !solicitud && !cerrado ? (
        <p className={styles.sigue}>
          Llega 15 minutos antes. Al subir, dicta tu PIN y paga el saldo al conductor.
        </p>
      ) : null}
      <ActivarAvisos codigo={ticket.codigo} className={styles.avisar} />
      <VerificarCuenta volver="/cali/ticket" />
      <div className={styles.enlaces}>
        {ticket.conductor && ['confirmada', 'abordado'].includes(ticket.estado) && !porPagar ? (
          <RouterLink to={`/chat/C:${ticket.codigo}`}>
            <MessageCircle size={17} aria-hidden="true" /> Escribir al conductor
          </RouterLink>
        ) : null}
        {llamar &&
        ticket.conductor &&
        ['confirmada', 'abordado'].includes(ticket.estado) &&
        !porPagar ? (
          <button type="button" onClick={() => llamar(`C:${ticket.codigo}`, ticket.conductor)}>
            <Phone size={17} aria-hidden="true" /> Llamar
          </button>
        ) : null}
        {e < 2 && !cerrado ? (
          <button type="button" onClick={handleCancel}>
            {solicitud ? 'Cancelar solicitud' : 'Cancelar reserva'}
          </button>
        ) : null}
      </div>
      {porPagar ? (
        <BarraFlotante
          accion={{
            texto: abriendo ? 'Abriendo…' : 'Pagar abono',
            onClick: () => void pagarAbono(),
            disabled: abriendo,
          }}
          resumen={{ titulo: copFormatter(abono), texto: 'Abono del 30%' }}
        />
      ) : hayCarro && ticket.puesto_libre ? (
        <BarraFlotante
          accion={{
            texto: abriendo ? 'Abriendo…' : 'Pagar abono',
            onClick: () => void confirmarSolicitud(),
            disabled: abriendo,
          }}
          resumen={{ titulo: copFormatter(abono), texto: 'Abono del 30%' }}
        />
      ) : cerrado || solicitud ? (
        <BarraFlotante
          accion={{
            texto: hayCarro ? 'Elegir otro puesto' : 'Ver salidas',
            onClick: () =>
              navigate(
                hayCarro
                  ? `/cali?de=${ticket.origen}&salida=${ticket.salida_id}`
                  : `/cali?de=${ticket.origen}`,
              ),
          }}
        />
      ) : (
        <BarraFlotante accion={{ texto: 'Cómo llegar', onClick: abrirMapa, Icono: MapPin }} />
      )}
    </div>
  );
}
