import { caliConductorCrearEncomienda, caliEncomiendaAvanzar } from '@domix/api';
import { copFormatter } from '@domix/core/format';
import {
  buildEncomiendaViewModel,
  type EncomiendaFormState,
  INITIAL_ENCOMIENDA_STATE,
} from '@domix/core/viewmodels';
import { useDomixFeedback } from '@domix/ui';
import { useLlamar } from '@domix/ui/llamada';
import { MessageCircle, Phone } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { Escena } from '../lib/Escena';
import s from '../lib/app.module.css';
import { OtrasPersonas } from '../lib/OtrasPersonas';
import { Marco } from '../lib/Marco';
import { type EncomiendaConductor, useMisSalidas } from '../lib/placa';
import c from './PlacaCarga.module.css';

const ESTADO: Record<string, string> = {
  recibida: 'Por recoger',
  pendiente: 'Por recoger',
  asignada: 'Por recoger',
  recolectada: 'Recogida',
  en_transito: 'En camino',
};

export function PlacaCarga() {
  const { openModal, toast } = useDomixFeedback();
  const llamar = useLlamar();
  const { datos, recargar } = useMisSalidas();
  const [medidas, setMedidas] = useState<EncomiendaFormState>(INITIAL_ENCOMIENDA_STATE);
  const v = buildEncomiendaViewModel(medidas, (p) => setMedidas((prev) => ({ ...prev, ...p })));
  const envios = datos?.encomiendas ?? [];

  const registrar = () =>
    openModal({
      title: 'Datos del envío',
      subtitle: `Cobras ${v.total}. Para ti ${v.con}.`,
      fields: [
        {
          name: 'tipo_ruta',
          label: 'Sentido',
          type: 'select',
          defaultValue: 'enviar_a_cali',
          options: [
            { value: 'enviar_a_cali', label: 'Buenaventura a Cali' },
            { value: 'traer_de_cali', label: 'Cali a Buenaventura' },
          ],
        },
        { name: 'descripcion_paquete', label: 'Qué va en el paquete', required: true },
        { name: 'remitente_nombre', label: 'Quién envía', required: true },
        {
          name: 'remitente_telefono',
          label: 'Celular de quien envía',
          type: 'tel',
          required: true,
        },
        { name: 'direccion_recogida', label: 'Dónde se recoge', required: true },
        { name: 'destinatario_nombre', label: 'Quién recibe', required: true },
        {
          name: 'destinatario_telefono',
          label: 'Celular de quien recibe',
          type: 'tel',
          required: true,
        },
        { name: 'direccion_entrega', label: 'Dónde se entrega', required: true },
      ],
      confirmLabel: 'Registrar',
      onConfirm: async (d) => {
        const { data, error } = await caliConductorCrearEncomienda({
          ...d,
          largo_cm: String(medidas.l),
          alto_cm: String(medidas.a),
          ancho_cm: String(medidas.n),
          peso_kg: String(medidas.kg),
          declarado_valor: String(medidas.dec),
        });
        const r = data as { id?: number } | null;
        if (error || !r?.id)
          throw new Error(error?.message ?? 'No se pudo registrar la encomienda.');
        toast(`Encomienda ENC-${r.id} registrada.`, 'success');
        await recargar();
      },
    });

  const avanzar = async (e: EncomiendaConductor, estado: string, codigo?: string) => {
    const { error } = await caliEncomiendaAvanzar({
      p_id: e.id,
      p_estado: estado,
      p_codigo: codigo ?? null,
    });
    if (error) throw new Error(error.message || 'No se pudo actualizar el envío.');
    await recargar();
  };
  const siguiente = (e: EncomiendaConductor) => {
    if (e.estado !== 'en_transito') {
      const estado = e.estado === 'recolectada' ? 'en_transito' : 'recolectada';
      void avanzar(e, estado).then(
        () => toast(estado === 'recolectada' ? 'Marcada como recogida.' : 'En camino.', 'success'),
        (x: Error) => toast(x.message, 'warn'),
      );
      return;
    }
    openModal({
      title: `Entregar a ${e.destinatario}`,
      subtitle: 'Pídele el código de entrega a quien recibe.',
      fields: [{ name: 'codigo', label: 'Código de entrega', required: true }],
      confirmLabel: 'Confirmar entrega',
      onConfirm: async (d) => {
        await avanzar(e, 'entregada', d.codigo);
        toast('Encomienda entregada.', 'success');
      },
    });
  };

  const campo = (
    nombre: string,
    unidad: string,
    valor: number | string,
    cambiar: (e: { target: { value: string } }) => void,
  ) => (
    <label className={s.campo}>
      {nombre}
      <span>
        <input type="number" inputMode="decimal" min="0" value={valor} onChange={cambiar} />
        {unidad}
      </span>
    </label>
  );

  return (
    <Marco>
      <div role="main" className={s.hoja}>
        <h1 className={s.titulo}>¿Qué vas a llevar?</h1>
        <div className={s.dos}>
          <div className={s.col}>
            <div className={c.escena}>
              <img src="/fotos/medir.webp" alt="" />
              <svg role="img" aria-label="Caja a escala según las medidas" viewBox="0 0 350 236">
                <defs>
                  <linearGradient id="t1" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#F3DDBD" />
                    <stop offset="1" stopColor="#E3C39B" />
                  </linearGradient>
                  <linearGradient id="t2" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#D9B588" />
                    <stop offset="1" stopColor="#C79F70" />
                  </linearGradient>
                  <linearGradient id="t3" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#BC9467" />
                    <stop offset="1" stopColor="#A37C51" />
                  </linearGradient>
                </defs>
                <path d={v.som} fill="#000" opacity=".4" />
                <path d={v.izq} fill="url(#t2)" />
                <path d={v.der} fill="url(#t3)" />
                <path d={v.top} fill="url(#t1)" />
                <path d={v.cinta} fill="#7CC243" />
                <path d={v.cin2} fill="#5F9A31" />
                <path d={v.eti} fill="#FBF7EF" />
              </svg>
            </div>
            <div className={c.tres}>
              {campo('Largo', 'cm', v.l, v.set_l)}
              {campo('Ancho', 'cm', v.n, v.set_n)}
              {campo('Alto', 'cm', v.a, v.set_a)}
            </div>
            <div className={c.dos}>
              {campo('Peso', 'kg', v.kg, v.set_kg)}
              {campo('¿Cuánto vale lo que va?', 'COP', v.dec, v.set_dec)}
            </div>
          </div>
          <div className={s.col}>
            <section className={`${s.caja} ${c.precio}`}>
              <span className={s.suave}>Para ti, el 70%</span>
              <div className={s.cifra}>{v.con}</div>
              <div className={s.fila}>
                <span className={s.suave}>Le cobras al cliente</span>
                <b>{v.total}</b>
              </div>
              <button type="button" onClick={registrar} className={s.boton}>
                Registrar encomienda
              </button>
            </section>
            <h2 className={s.h2}>Tus envíos</h2>
            {envios.length === 0 ? (
              <p className={s.suave}>{datos ? 'Ninguno por ahora.' : 'Cargando…'}</p>
            ) : null}
            {envios.map((e) => (
              <article key={e.id} className={`${s.caja} ${c.envio}`}>
                <div className={s.fila}>
                  <div>
                    <b>{e.articulo}</b>
                    <p className={s.suave}>
                      ENC-{e.id} · para ti {copFormatter(Number(e.pago_conductor ?? 0))}
                    </p>
                  </div>
                  <span className={s.dato} data-gris>
                    {ESTADO[e.estado] ?? e.estado}
                  </span>
                </div>
                <div className={s.ruta}>
                  <i />
                  <div>
                    <b>{e.recogida}</b>
                    <small>{e.remitente}</small>
                  </div>
                  <i />
                  <div>
                    <b>{e.entrega}</b>
                    <small>{e.destinatario}</small>
                  </div>
                </div>
                <div className={s.grupo}>
                  <button type="button" onClick={() => siguiente(e)} className={s.boton2}>
                    {e.estado === 'en_transito'
                      ? 'Entregar con código'
                      : e.estado === 'recolectada'
                        ? 'Salir con ella'
                        : 'Ya la recogí'}
                  </button>
                  <Link
                    to={`/chat/E:${e.id}`}
                    aria-label={`Escribir a ${e.remitente}`}
                    className={`${s.redondo} ${c.llamar}`}
                  >
                    <MessageCircle size={21} aria-hidden="true" />
                  </Link>
                  {llamar ? (
                    <button
                      type="button"
                      onClick={() => llamar(`E:${e.id}`, e.remitente)}
                      aria-label={`Llamar a ${e.remitente}`}
                      className={`${s.redondo} ${c.llamar}`}
                    >
                      <Phone size={21} aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
                <OtrasPersonas hilo={`E:${e.id}`} />
              </article>
            ))}
            <Escena de="paquetes" />
          </div>
        </div>
      </div>
    </Marco>
  );
}
