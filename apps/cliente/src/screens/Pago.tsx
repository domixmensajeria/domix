import { copFormatter, normTel, telefonoValido } from '@domix/core';
import { useDomixFeedback } from '@domix/ui';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { ArrowLeft, Lock, MapPin, Pencil, Phone, User } from 'lucide-react';
import { useClientSession } from '../lib/ClientSessionProvider';
import { useConfirmarPedido } from '../lib/useConfirmarPedido';
import { BarraFlotante } from '../lib/BarraFlotante';
import { Ajustes } from '../lib/Ajustes';
import { NotaUsd, Usd } from '../lib/dolares';
import { MetodosPago } from '../lib/MetodosPago';
import { useMetodosPago } from '../lib/useMetodosPago';
import { FOTO_SERVICIO, NOMBRE_SERVICIO, renglones } from '../lib/resumenPedido';
import { useAutorizo } from '../legal/useAutorizo';
import { usePagoLogic } from './Pago.logic';
import styles from './Pago.module.css';

const NOMBRE_KEY = 'domix_cliente_nombre';

/** Confirmación del pedido: qué va, cómo se paga y a dónde llega. */
export function Pago() {
  const session = useClientSession();
  const { ques, tams, draft, update, cot } = usePagoLogic();
  const { confirmar: pedir, enviando } = useConfirmarPedido(draft, cot);
  const { toast } = useDomixFeedback();
  const autorizo = useAutorizo('pedido');
  const { metodos, valor, elegir } = useMetodosPago(draft, update, cot.total);
  const [nombre, setNombre] = useState(() => localStorage.getItem(NOMBRE_KEY) ?? '');
  const [celular, setCelular] = useState(() => localStorage.getItem('domix_cliente_phone') ?? '');
  const total = cot.listo ? copFormatter(cot.total) : '—';
  const [calle, ...zona] = (draft.dropoffText || 'Elige tu destino').split(',');

  useEffect(() => {
    void session.refreshWallet();
    // Solo al abrir la pantalla.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const categoria = (ques as Array<{ n: string; on: boolean }>).find((q) => q.on)?.n ?? 'Paquete';
  const tamano = (tams as Array<{ n: string; on: boolean }>).find((x) => x.on)?.n ?? '';
  const mandado = draft.svc === 'mandado';
  const detalle = mandado ? '' : [categoria, tamano].filter(Boolean).join(' · ');
  const confirmar = () => {
    const falta = autorizo.revisar();
    if (falta) return void toast(falta, 'warn');
    const telefono = normTel(session.phone ?? celular);
    if (telefonoValido(telefono)) autorizo.guardar({ telefono });
    void pedir({ nombre, celular, metodo: valor, detalle });
  };

  return (
    <div className={styles.pantalla}>
      <header className={styles.cabeza}>
        <Link to="/pedir/paquete" aria-label="Volver">
          <ArrowLeft size={19} strokeWidth={1.7} aria-hidden="true" />
        </Link>
        <Ajustes movil />
      </header>
      <h1>
        Confirma tu <b>pedido</b>
      </h1>

      <article className={styles.item}>
        <img src={FOTO_SERVICIO[draft.svc]} alt="" />
        <div>
          <b>{NOMBRE_SERVICIO[draft.svc]}</b>
          {mandado ? null : (
            <span>
              {categoria}
              {tamano ? ' · ' : null}
              {tamano || null}
            </span>
          )}
          <p>{draft.necesita}</p>
          <strong>
            {total} {cot.listo ? <Usd cop={cot.total} /> : null}
          </strong>
        </div>
        <Link to="/pedir/paquete" aria-label="Editar el paquete">
          <Pencil size={18} aria-hidden="true" />
        </Link>
      </article>
      <dl className={styles.cuentas}>
        {renglones(draft, cot).map(([a, b]) => (
          <div key={a}>
            <dt>{a}</dt>
            <dd>{b}</dd>
          </div>
        ))}
      </dl>

      {draft.svc === 'mandado' && draft.compra > 0 ? (
        <p className={styles.compra}>
          La compra, cerca de {copFormatter(draft.compra)}, va aparte. La cuadras con el
          domiciliario.
        </p>
      ) : null}

      <h2>Cómo pagas</h2>
      <MetodosPago metodos={metodos} valor={valor} onElegir={elegir} />
      <NotaUsd />
      <Link to="/cuenta" className={styles.recargar}>
        Recargar mi saldo
      </Link>

      <h2>Dónde entregamos</h2>
      <div className={styles.entrega}>
        <i>
          <MapPin size={22} strokeWidth={1.8} aria-hidden="true" />
        </i>
        <div>
          <b>{calle}</b>
          <span>{zona.join(',').trim()}</span>
        </div>
        <Link to="/pedir" aria-label="Cambiar la dirección">
          <Pencil size={18} aria-hidden="true" />
        </Link>
      </div>
      <dl className={styles.cuentas}>
        <div>
          <dt>Tiempo estimado</dt>
          <dd>{cot.listo ? `${cot.etaMin} min` : '—'}</dd>
        </div>
      </dl>

      <h2>Quién pide</h2>
      <div className={styles.campos}>
        <label>
          <User size={19} strokeWidth={1.7} aria-hidden="true" />
          <input
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            aria-label="Tu nombre"
            placeholder="Tu nombre"
            autoComplete="name"
          />
        </label>
        {session.verified ? null : (
          <label>
            <Phone size={19} strokeWidth={1.7} aria-hidden="true" />
            <input
              value={celular}
              onChange={(e) => setCelular(e.target.value)}
              aria-label="Tu celular (WhatsApp)"
              placeholder="Tu celular (WhatsApp)"
              inputMode="tel"
              autoComplete="tel"
            />
          </label>
        )}
      </div>
      <div className={styles.permiso}>{autorizo.nodo}</div>
      <BarraFlotante
        accion={{
          texto: enviando ? 'Un momento…' : valor === 'cash' ? 'Confirmar' : 'Pagar',
          onClick: confirmar,
          disabled: enviando || !cot.listo,
          Icono: Lock,
        }}
        resumen={{ titulo: total, texto: valor === 'cash' ? 'Pagas al recibir' : 'Total' }}
      />
    </div>
  );
}
