import { copFormatter, textoEquipaje } from '@domix/core';
import { Carro, sonar, useDomixFeedback } from '@domix/ui';
import { Car, Download, Maximize2, Share2, X } from 'lucide-react';
import { useMemo, useRef, useState, type CSSProperties } from 'react';
import { faltan, horaCorta, useAhora, type TicketCali } from './cali';
import styles from './PaseAbordar.module.css';
import { compartirPase, guardarPase, SIGLA, trazos } from './paseImagen';

/** Qué tanto del camino va recorrido, según el estado real del viaje. */
function avance(t: TicketCali, ahora: number): number {
  if (t.estado_salida === 'completada') return 1;
  if (t.estado_salida === 'en_ruta') return 0.62;
  if (t.estado === 'abordado') return 0.34;
  const horas = (new Date(t.hora).getTime() - ahora) / 3600000;
  return Math.max(0.06, 0.28 - Math.max(0, horas) * 0.02);
}

/** Tiquete vertical: ruta, abordaje y colilla con QR. El conductor lee el QR o pide el PIN. */
export function PaseAbordar({
  ticket,
  muestra = false,
}: {
  ticket: TicketCali;
  muestra?: boolean;
}) {
  const ahora = useAhora(muestra ? 60000 : 1000);
  const { toast } = useDomixFeedback();
  const qr = useMemo(() => trazos(ticket.codigo), [ticket.codigo]);
  const grande = useRef<HTMLDialogElement | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const abonado = Number(ticket.abono_pagado ?? 0);
  const pago = ticket.estado === 'confirmada' || ticket.estado === 'abordado';
  const equipaje = textoEquipaje(ticket.equipaje_detalle).map((t) => t.replace(/^\S+ /, ''));
  const hora = new Date(ticket.hora);
  const resta = hora.getTime() - ahora;
  const lleva = avance(ticket, ahora);
  const estado = muestra
    ? 'Confirmado'
    : ticket.estado_salida === 'completada'
      ? 'Llegaste'
      : ticket.estado_salida === 'en_ruta'
        ? 'En ruta'
        : resta > 0 && resta < 86400000
          ? `Sale en ${faltan(resta)}`
          : pago
            ? 'Confirmado'
            : 'Falta tu abono';
  const dato = (etiqueta: string, valor: string | number) => (
    <div>
      <span>{etiqueta}</span>
      <b>{valor}</b>
    </div>
  );
  const qrGrafico = (
    <svg
      viewBox={`-1 -1 ${qr.n + 2} ${qr.n + 2}`}
      role="img"
      aria-label={`Código QR ${ticket.codigo}`}
    >
      <path d={qr.d} fill="#0b0b0c" />
    </svg>
  );
  const sacar = async (hacer: (t: TicketCali) => Promise<unknown>) => {
    if (ocupado) return;
    setOcupado(true);
    sonar('toque');
    try {
      await hacer(ticket);
    } catch {
      toast('No pudimos crear la imagen. Toma una captura de pantalla.', 'warn');
    }
    setOcupado(false);
  };

  return (
    <article
      className={styles.pase}
      data-muestra={muestra || undefined}
      aria-label={`Tiquete ${ticket.codigo}`}
    >
      <section className={styles.ruta}>
        <header>
          <div>
            <span>Desde</span>
            <b translate="no">{SIGLA[ticket.origen] ?? ticket.origen}</b>
            <small>{ticket.origen}</small>
          </div>
          <em data-pago={pago || undefined}>{estado}</em>
          <div>
            <span>Hacia</span>
            <b translate="no">{SIGLA[ticket.destino] ?? ticket.destino}</b>
            <small>{ticket.destino}</small>
          </div>
        </header>
        <div className={styles.carro} aria-hidden="true">
          <div>
            <Carro />
          </div>
        </div>
        <div className={styles.barra} style={{ '--va': `${lleva * 100}%` } as CSSProperties}>
          <i>
            <Car size={13} strokeWidth={2.4} aria-hidden="true" />
          </i>
        </div>
        <div className={styles.datos}>
          {dato('Puesto', ticket.puesto)}
          {dato('Placa', ticket.placa ?? 'Por asignar')}
          {dato('Conductor', ticket.conductor?.split(' ')[0] || 'Por asignar')}
        </div>
      </section>

      <section className={styles.salida}>
        <div>
          <span>
            {hora.toLocaleDateString('es-CO', { weekday: 'short', day: 'numeric', month: 'short' })}
          </span>
          <b>{horaCorta(ticket.hora)}</b>
        </div>
        <div>
          <span>Pasajero</span>
          <b>{ticket.pasajero?.split(' ').slice(0, 2).join(' ') ?? ''}</b>
        </div>
        <p>
          {ticket.punto_encuentro}
          {equipaje.length ? ` · ${equipaje.join(', ')}` : ''}
        </p>
      </section>

      <section className={styles.colilla} data-pago={pago || undefined}>
        <span className={styles.admite}>Admite 1</span>
        <i className={styles.sello} aria-hidden="true">
          <b>DOMIX</b>
        </i>
        <button
          type="button"
          className={styles.qr}
          disabled={!pago || muestra}
          aria-label="Ver el código QR en grande"
          onClick={() => grande.current?.showModal()}
        >
          {qrGrafico}
          {pago && !muestra ? <Maximize2 size={14} aria-hidden="true" /> : null}
        </button>
        <b className={styles.codigo} translate="no">
          {ticket.codigo}
        </b>
        {pago && ticket.pin ? (
          <p className={styles.pin} translate="no" aria-label={`PIN ${ticket.pin}`}>
            {[...ticket.pin].map((n, i) => (
              <b key={i}>{n}</b>
            ))}
          </p>
        ) : null}
        <small>
          {pago ? 'Muestra el QR o dicta el PIN al subir' : 'Tu PIN aparece al pagar el abono'}
        </small>
        <footer>
          <span>{ticket.estado === 'abordado' ? 'Pagaste al subir' : 'Pagas al subir'}</span>
          <b>{copFormatter(Number(ticket.saldo ?? ticket.precio - abonado))}</b>
        </footer>
      </section>

      {muestra ? null : (
        <div className={styles.acciones}>
          <button type="button" disabled={ocupado} onClick={() => void sacar(guardarPase)}>
            <Download size={17} aria-hidden="true" /> Guardar
          </button>
          <button type="button" disabled={ocupado} onClick={() => void sacar(compartirPase)}>
            <Share2 size={17} aria-hidden="true" /> Compartir
          </button>
        </div>
      )}
      <dialog
        ref={grande}
        className={styles.grande}
        aria-label="Código QR para el conductor"
        onClick={() => grande.current?.close()}
      >
        <button type="button" aria-label="Cerrar">
          <X size={20} />
        </button>
        {qrGrafico}
        <b translate="no">{ticket.pin}</b>
        <p>Muéstralo al conductor</p>
      </dialog>
    </article>
  );
}
