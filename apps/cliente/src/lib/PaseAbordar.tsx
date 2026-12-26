import { domix_logo_blanco } from '@domix/assets';
import { copFormatter, textoEquipaje } from '@domix/core';
import { sonar, useDomixFeedback } from '@domix/ui';
import { Car, Download, Maximize2, Share2, X } from 'lucide-react';
import { useMemo, useRef, useState, type CSSProperties } from 'react';
import { faltan, horaCorta, useAhora, type TicketCali } from './cali';
import { Usd } from './dolares';
import { useIdioma } from './idioma';
import styles from './PaseAbordar.module.css';
import {
  celularCorto,
  compartirPase,
  estadoPase,
  FOTO_PASE,
  guardarPase,
  SIGLA,
} from './paseImagen';
import { barras, trazos } from '@domix/ui/codigos';

/** Qué tanto del camino va recorrido, según el estado real del viaje. */
function avance(t: TicketCali, ahora: number): number {
  if (t.estado_salida === 'completada') return 1;
  if (t.estado_salida === 'en_ruta') return 0.62;
  if (t.estado === 'abordado') return 0.34;
  const horas = (new Date(t.hora).getTime() - ahora) / 3600000;
  return Math.max(0.06, 0.28 - Math.max(0, horas) * 0.02);
}

const antes = (iso: string, min: number) =>
  horaCorta(new Date(new Date(iso).getTime() - min * 60000).toISOString());

/**
 * Pase de abordar. Existe desde que la persona pide su puesto: el QR la identifica siempre y al
 * escanearlo el conductor ve si ya puede subir.
 */
export function PaseAbordar({
  ticket,
  muestra = false,
}: {
  ticket: TicketCali;
  muestra?: boolean;
}) {
  const en = useIdioma() === 'en';
  const ahora = useAhora(muestra ? 60000 : 1000);
  const { toast } = useDomixFeedback();
  const qr = useMemo(() => trazos(ticket.codigo), [ticket.codigo]);
  const tiras = useMemo(() => barras(ticket.codigo), [ticket.codigo]);
  const grande = useRef<HTMLDialogElement | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const pago = ticket.estado === 'confirmada' || ticket.estado === 'abordado';
  const equipaje = textoEquipaje(ticket.equipaje_detalle).map((t) => t.replace(/^\S+ /, ''));
  const hora = new Date(ticket.hora);
  const resta = hora.getTime() - ahora;
  const estado = estadoPase(ticket);
  const saldo = Number(ticket.saldo ?? ticket.precio - Number(ticket.abono_pagado ?? 0));

  const dato = (etiqueta: string, valor: string | number | null | undefined, clase?: string) => (
    <div className={clase}>
      <dt>{etiqueta}</dt>
      <dd>{valor || 'Por asignar'}</dd>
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
    <div className={styles.marco} data-muestra={muestra || undefined}>
      <article className={styles.pase} aria-label={`Pase de abordar ${ticket.codigo}`}>
        <section className={styles.viaje}>
          <header>
            <img src={FOTO_PASE} alt="" className={styles.foto} />
            <img src={domix_logo_blanco} alt="Domix" className={styles.logo} />
            <span className={styles.tipo}>Pase de abordar</span>
            <div className={styles.ruta}>
              <div>
                <b translate="no">{SIGLA[ticket.origen] ?? ticket.origen}</b>
                <small>{ticket.origen}</small>
              </div>
              <div>
                <b translate="no">{SIGLA[ticket.destino] ?? ticket.destino}</b>
                <small>{ticket.destino}</small>
              </div>
            </div>
          </header>
          <div
            className={styles.barra}
            style={{ '--va': `${avance(ticket, ahora) * 100}%` } as CSSProperties}
          >
            <i>
              <Car size={13} strokeWidth={2.4} aria-hidden="true" />
            </i>
          </div>
          <dl className={styles.datos}>
            {dato(
              'Fecha',
              hora.toLocaleDateString(en ? 'en-US' : 'es-CO', {
                weekday: 'short',
                day: 'numeric',
                month: 'short',
              }),
            )}
            {dato('Sale', horaCorta(ticket.hora))}
            {dato('Llega a las', antes(ticket.hora, 15))}
            {dato('Puesto', ticket.puesto, styles.puesto)}
            {dato('Placa', ticket.placa)}
            {dato('Conductor', ticket.conductor?.split(' ')[0])}
            {dato('Punto de encuentro', ticket.punto_encuentro, styles.ancho)}
          </dl>
        </section>

        <section className={styles.colilla} data-pago={pago || undefined}>
          <span className={styles.estado} data-tono={estado.tono}>
            {muestra
              ? 'Confirmado'
              : pago && resta > 0 && resta < 86400000 && ticket.estado === 'confirmada'
                ? `Sale en ${faltan(resta)}`
                : estado.texto}
          </span>
          <div className={styles.persona}>
            <dl>
              {dato('Pasajero', ticket.pasajero)}
              {ticket.telefono ? dato('Celular', celularCorto(ticket.telefono)) : null}
              {dato('Equipaje', equipaje.join(', ') || 'Sin equipaje')}
            </dl>
            <button
              type="button"
              className={styles.qr}
              disabled={muestra}
              aria-label="Ver el código QR en grande"
              onClick={() => grande.current?.showModal()}
            >
              {qrGrafico}
              {muestra ? null : <Maximize2 size={13} aria-hidden="true" />}
            </button>
          </div>
          {pago && ticket.pin ? (
            <p className={styles.pin} translate="no" aria-label={`PIN ${ticket.pin}`}>
              <span>PIN</span>
              {[...ticket.pin].map((n, i) => (
                <b key={i}>{n}</b>
              ))}
            </p>
          ) : null}
          <div className={styles.barras}>
            <svg
              viewBox={`0 0 ${tiras.n} 10`}
              preserveAspectRatio="none"
              role="img"
              aria-label={`Código de barras ${ticket.codigo}`}
            >
              <path d={tiras.d} />
            </svg>
            <p>
              <b translate="no">{ticket.codigo}</b>
              <span>Admite 1</span>
            </p>
          </div>
          <footer>
            <span>
              {ticket.estado === 'abordado'
                ? 'Pagaste al subir'
                : pago
                  ? 'Pagas al subir'
                  : 'Valor del puesto'}
            </span>
            <b>
              {copFormatter(saldo)} <Usd cop={saldo} />
            </b>
          </footer>
        </section>
      </article>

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
        <b translate="no">{pago && ticket.pin ? ticket.pin : ticket.codigo}</b>
        <p>Muéstralo al conductor</p>
      </dialog>
    </div>
  );
}
