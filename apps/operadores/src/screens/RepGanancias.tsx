import { conductorResumen, saldoRepartidor, solicitarRetiro } from '@domix/api/rpcs';
import { img_ba504eb2 } from '@domix/assets';
import { copFormatter } from '@domix/core';
import { trackDomixEvent, useDomixFeedback } from '@domix/ui';
import { ArrowDownToLine, Plus } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import s from '../lib/app.module.css';
import { useCourierSession } from '../lib/CourierSessionProvider';
import { Marco } from '../lib/Marco';
import { LogosPago } from '@domix/ui/medios';
import c from './RepGanancias.module.css';

interface Saldo {
  retirado: number;
  pendiente: number;
  disponible: number;
  entregas: number;
}
interface Resumen {
  dias: Array<{ fecha: string; ganado: number; viajes: number }>;
  total: { ganado: number; viajes: number };
  recientes: Array<{
    tipo: string;
    detalle: string;
    destino: string;
    monto: number;
    cuando: string;
  }>;
}

const LETRA = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
const RECARGA: Record<string, string> = {
  aprobada: 'Recarga aprobada. Ya está en tu saldo.',
  rechazada: 'Wompi rechazó la recarga. No se te cobró nada.',
};

export function RepGanancias() {
  const { openModal, toast } = useDomixFeedback();
  const { session, startTopupWompi, wompiStatus } = useCourierSession();
  const profileId = session?.profileId;
  const [saldo, setSaldo] = useState<Saldo | null>(null);
  const [resumen, setResumen] = useState<Resumen | null>(null);
  const [dia, setDia] = useState<number | null>(null);

  const cargar = useCallback(async () => {
    if (!profileId) return;
    const [sal, r] = await Promise.all([saldoRepartidor(profileId), conductorResumen(7)]);
    const fila = (Array.isArray(sal.data) ? sal.data[0] : sal.data) as Partial<Saldo> | null;
    if (fila) {
      setSaldo({
        retirado: Number(fila.retirado ?? 0),
        pendiente: Number(fila.pendiente ?? 0),
        disponible: Number(fila.disponible ?? 0),
        entregas: Number(fila.entregas ?? 0),
      });
    }
    const rr = r.data as (Resumen & { ok?: boolean }) | null;
    if (rr?.ok) setResumen(rr);
  }, [profileId]);

  useEffect(() => {
    const t = window.setTimeout(() => void cargar(), 0);
    return () => window.clearTimeout(t);
  }, [cargar, wompiStatus]);

  const monto = (v: Record<string, string>) => {
    const m = Math.round(Number(v.monto) || 0);
    if (m < 10000) throw new Error('El valor mínimo es de $10.000.');
    return m;
  };
  const campo = {
    name: 'monto',
    label: 'Valor en pesos (mínimo 10.000)',
    type: 'number' as const,
    required: true,
  };

  const retirar = () =>
    openModal({
      title: 'Retirar a mi cuenta',
      subtitle: 'Te lo enviamos a la cuenta registrada en Cuenta.',
      summaryRows: [
        { label: 'Disponible', value: copFormatter(saldo?.disponible ?? 0) },
        { label: 'En proceso', value: copFormatter(saldo?.pendiente ?? 0) },
      ],
      fields: [campo],
      confirmLabel: 'Pedir retiro',
      onConfirm: async (v) => {
        const m = monto(v as Record<string, string>);
        if (!profileId) throw new Error('Inicia sesión de nuevo.');
        const { data, error } = await solicitarRetiro({ p_courier_id: profileId, p_monto: m });
        const fila = (Array.isArray(data) ? data[0] : data) as {
          ok?: boolean;
          motivo?: string;
        } | null;
        if (error || !fila?.ok) throw new Error(fila?.motivo ?? 'No pudimos registrar el retiro.');
        toast(`Retiro de ${copFormatter(m)} solicitado.`, 'success');
        await cargar();
      },
    });

  const recargar = () =>
    openModal({
      title: 'Recargar saldo',
      subtitle: 'Tarjeta, Nequi, PSE, Bancolombia o DaviPlata.',
      fields: [campo],
      confirmLabel: 'Ir a pagar',
      onConfirm: async (v) => {
        const m = monto(v as Record<string, string>);
        trackDomixEvent({
          eventName: 'InitiateCheckout',
          value: m,
          currency: 'COP',
          metadata: { wompi_flow: 'conductor_wallet' },
        });
        const url = await startTopupWompi(m);
        if (!url) throw new Error('No pudimos abrir Wompi. Intenta de nuevo.');
        window.location.href = url;
      },
    });

  const dias = resumen?.dias ?? [];
  const maxDia = Math.max(1, ...dias.map((d) => Number(d.ganado)));
  const sel = dia ?? dias.length - 1;
  const elegido = dias[sel];

  return (
    <Marco accion={{ texto: 'Retirar', onClick: retirar, I: ArrowDownToLine }}>
      <div role="main" className={s.hoja}>
        <h1 className={s.titulo}>Ganancias</h1>
        {wompiStatus ? (
          <p className={s.caja} role="status">
            {RECARGA[wompiStatus] ?? 'Estamos confirmando tu recarga con Wompi…'}
          </p>
        ) : null}
        <div className={s.dos}>
          <div className={s.col}>
            <section className={`${s.foto} ${c.saldo}`}>
              <img src="/fotos/domi-moto.webp" alt="" style={{ objectPosition: '55% 24%' }} />
              <span>Disponible para retirar</span>
              <div className={s.cifra}>{saldo ? copFormatter(saldo.disponible) : '—'}</div>
              <div className={c.acciones}>
                <button type="button" onClick={retirar} className={s.boton}>
                  <ArrowDownToLine size={20} aria-hidden="true" /> Retirar
                </button>
                <button type="button" onClick={recargar} className={s.boton2}>
                  <Plus size={20} aria-hidden="true" /> Recargar
                </button>
              </div>
              <LogosPago ancho={34} />
            </section>
            <div className={`${s.caja} ${s.datos}`}>
              <div>
                <b>{saldo?.entregas ?? '—'}</b>
                <span>entregas</span>
              </div>
              <div>
                <b>{saldo ? copFormatter(saldo.pendiente) : '—'}</b>
                <span>en proceso</span>
              </div>
              <div>
                <b>{saldo ? copFormatter(saldo.retirado) : '—'}</b>
                <span>ya retirado</span>
              </div>
            </div>
          </div>
          <div className={s.col}>
            <section className={s.caja}>
              <div className={s.fila}>
                <h2 className={s.h2}>Últimos 7 días</h2>
                <b className={c.total}>
                  {resumen ? copFormatter(Number(resumen.total.ganado)) : '—'}
                </b>
              </div>
              {dias.length ? (
                <>
                  <div className={c.barras}>
                    {dias.map((d, i) => (
                      <button
                        key={d.fecha}
                        type="button"
                        aria-pressed={i === sel}
                        aria-label={`${new Date(`${d.fecha}T12:00:00`).toLocaleDateString('es-CO', { weekday: 'long' })}: ${copFormatter(Number(d.ganado))}`}
                        onClick={() => setDia(i)}
                      >
                        <i
                          style={{ height: `${Math.max(5, (Number(d.ganado) / maxDia) * 100)}%` }}
                        />
                        <span>{LETRA[new Date(`${d.fecha}T12:00:00`).getDay()]}</span>
                      </button>
                    ))}
                  </div>
                  <p className={s.suave}>
                    {sel === dias.length - 1
                      ? 'Hoy'
                      : new Date(`${elegido!.fecha}T12:00:00`).toLocaleDateString('es-CO', {
                          weekday: 'long',
                          day: 'numeric',
                        })}
                    : {copFormatter(Number(elegido!.ganado))} en {elegido!.viajes}{' '}
                    {Number(elegido!.viajes) === 1 ? 'servicio' : 'servicios'}
                  </p>
                </>
              ) : null}
            </section>
            <section className={s.col}>
              <h2 className={s.h2}>Tus servicios</h2>
              {resumen && resumen.recientes.length === 0 ? (
                <p className={s.suave}>
                  Aún no tienes servicios esta semana. Conéctate en Inicio para recibir pedidos.
                </p>
              ) : null}
              {resumen?.recientes.length ? (
                <div className={s.lista}>
                  {resumen.recientes.map((r, i) => (
                    <div key={`${r.cuando}-${i}`} className={s.item}>
                      <i>
                        <img
                          src={r.tipo === 'cali' ? '/fotos/camioneta.webp' : img_ba504eb2}
                          alt=""
                        />
                      </i>
                      <div>
                        <b>
                          {r.tipo === 'cali' ? `Viaje ${r.detalle}` : `${r.detalle} a ${r.destino}`}
                        </b>
                        <small>
                          {new Date(r.cuando).toLocaleString('es-CO', {
                            weekday: 'short',
                            day: 'numeric',
                            hour: 'numeric',
                            minute: '2-digit',
                          })}
                        </small>
                      </div>
                      <strong>+{copFormatter(Number(r.monto))}</strong>
                    </div>
                  ))}
                </div>
              ) : null}
            </section>
          </div>
        </div>
      </div>
    </Marco>
  );
}
