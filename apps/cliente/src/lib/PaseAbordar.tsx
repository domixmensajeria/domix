import { copFormatter, textoEquipaje } from '@domix/core';
import { pide_carro } from '@domix/assets';
import qrcode from 'qrcode-generator';
import { useMemo } from 'react';
import { Barras } from './Barras';
import { horaCorta, type TicketCali } from './cali';
import styles from './PaseAbordar.module.css';

const SIGLA: Record<string, string> = { Buenaventura: 'BUN', Cali: 'CLO' };
const ESTADO: Record<string, string> = {
  por_verificar: 'Por verificar',
  confirmada: 'Confirmado',
  abordado: 'A bordo',
  cancelada: 'Cancelado',
};

/** Pase de abordar: el QR y las barras llevan el código que valida el conductor. */
export function PaseAbordar({ ticket }: { ticket: TicketCali }) {
  const qr = useMemo(() => {
    const q = qrcode(0, 'M');
    q.addData(ticket.codigo);
    q.make();
    return q.createDataURL(6, 0);
  }, [ticket.codigo]);

  const faltaAbono = ticket.estado === 'por_verificar' && ticket.metodo_pago === 'wompi';
  const salida = new Date(ticket.hora);
  const abordaje = new Date(salida.getTime() - 15 * 60000).toISOString();
  const abonado = Number(ticket.abono_pagado ?? 0);
  const equipaje = textoEquipaje(ticket.equipaje_detalle);
  const dato = (etiqueta: string, valor: string | number) => (
    <div>
      <span>{etiqueta}</span>
      <b>{valor}</b>
    </div>
  );

  return (
    <article className={styles.pase} aria-label={`Pase de abordar ${ticket.codigo}`}>
      <header>
        <strong>Domix · Pase de abordar</strong>
        <em data-estado={ticket.estado}>
          {faltaAbono ? 'Falta el abono' : (ESTADO[ticket.estado] ?? ticket.estado)}
        </em>
      </header>
      <div className={styles.ruta}>
        <div>
          <h2>{SIGLA[ticket.origen] ?? ticket.origen}</h2>
          <span>{ticket.origen}</span>
        </div>
        <img src={pide_carro} alt="" />
        <div>
          <h2>{SIGLA[ticket.destino] ?? ticket.destino}</h2>
          <span>{ticket.destino}</span>
        </div>
      </div>
      <div className={styles.rejilla}>
        {dato(
          'Fecha',
          salida.toLocaleDateString('es-CO', { weekday: 'short', day: '2-digit', month: 'short' }),
        )}
        {dato('Abordaje', horaCorta(abordaje))}
        {dato('Sale', horaCorta(ticket.hora))}
        {dato('Puesto', ticket.puesto)}
        {dato('Placa', ticket.placa ?? 'Por asignar')}
        {dato('Vehículo', ticket.modelo || 'Placa blanca')}
      </div>
      <div className={styles.fila}>
        {dato('Pasajero', ticket.pasajero ?? '—')}
        {dato('Conductor', ticket.conductor || 'Por asignar')}
      </div>
      <div className={styles.fila}>
        {dato('Punto de encuentro', ticket.punto_encuentro ?? 'Por confirmar')}
      </div>
      <div className={styles.equipaje}>
        <span>Equipaje</span>
        <div>
          {equipaje.length ? (
            equipaje.map((t) => <i key={t}>{t}</i>)
          ) : (
            <i>
              {ticket.equipaje === 'ninguno' || !ticket.equipaje
                ? 'Sin equipaje'
                : `Equipaje ${ticket.equipaje}`}
            </i>
          )}
        </div>
        {ticket.nota ? <p>“{ticket.nota}”</p> : null}
      </div>
      <div className={styles.fila}>
        {dato('Abonado', copFormatter(abonado))}
        {dato('Pagas al subir', copFormatter(Number(ticket.saldo ?? ticket.precio - abonado)))}
        {dato('Medio', ticket.metodo_pago ?? 'efectivo')}
      </div>
      <div className={styles.corte} aria-hidden="true" />
      <div className={styles.talon}>
        <img src={qr} alt={`Código QR ${ticket.codigo}`} />
        <div>
          <Barras codigo={ticket.codigo} />
          <b>{ticket.codigo}</b>
          <span>Muéstralo al subir</span>
        </div>
      </div>
    </article>
  );
}
