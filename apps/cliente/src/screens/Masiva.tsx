import { crearEntregaMasiva } from '@domix/api';
import { img_f56f6ab7 } from '@domix/assets';
import { copFormatter, normTel, telefonoValido } from '@domix/core';
import { CampoCelular } from '@domix/ui';
import { ArrowLeft, CircleCheck, Minus, Plus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import f from '../lib/Cotizador.module.css';
import { Ajustes } from '../lib/Ajustes';
import { useMasivaLogic } from './Masiva.logic';
import { useAutorizo } from '../legal/useAutorizo';

const FRANJA = ['manana', 'tarde', 'todo_el_dia'] as const;
const fecha = (sumar: number) => {
  const d = new Date();
  d.setDate(d.getDate() + sumar);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** Distribución masiva: cantidad y horario primero, datos de recogida después. */
export function Masiva() {
  const navigate = useNavigate();
  const m = useMasivaLogic();
  const [d, setD] = useState(() => ({
    negocio: '',
    contacto: localStorage.getItem('domix_cliente_nombre') ?? '',
    nit: '',
    celular: localStorage.getItem('domix_cliente_phone') ?? '',
    recogida: '',
    detalle: '',
    destinos: '',
    dia: fecha(2),
  }));
  const poner = (k: keyof typeof d) => (e: { target: { value: string } }) =>
    setD((x) => ({ ...x, [k]: e.target.value }));
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const autorizo = useAutorizo('masiva');
  const [listo, setListo] = useState<{ codigo: string; total: number } | null>(null);

  const agendar = async (e: FormEvent) => {
    e.preventDefault();
    if (m.p1) return m.ir2();
    if (d.negocio.trim().length < 2) return setError('Escribe el nombre de tu negocio.');
    if (!telefonoValido(d.celular)) return setError('Revisa tu celular.');
    if (d.recogida.trim().length < 4) return setError('Escribe dónde recogemos.');
    if (d.detalle.trim().length < 3) return setError('Cuéntanos qué vamos a repartir.');
    setError(null);
    const falta = autorizo.revisar();
    if (falta) return setError(falta);
    autorizo.guardar({ telefono: normTel(d.celular) });
    setEnviando(true);
    const r = await crearEntregaMasiva({
      nombre_comercio: d.negocio.trim(),
      contacto_nombre: d.contacto.trim(),
      telefono: normTel(d.celular),
      nit_o_doc: d.nit.trim(),
      direccion_recogida: d.recogida.trim(),
      descripcion_carga: d.detalle.trim(),
      cantidad_unidades: m.q,
      fecha_programada: m.dia === 'Hoy' ? fecha(0) : m.dia === 'Mañana' ? fecha(1) : d.dia,
      franja_horaria: FRANJA[m.franja],
      destinos: d.destinos
        .split('\n')
        .map((x) => x.trim())
        .filter(Boolean),
    });
    setEnviando(false);
    const x = r.data as {
      ok?: boolean;
      error?: string;
      codigo?: string;
      total_estimado?: number;
    } | null;
    if (r.error || !x?.ok || !x.codigo) {
      return setError(x?.error ?? 'No pudimos agendar la recogida. Intenta de nuevo.');
    }
    setListo({ codigo: x.codigo, total: Number(x.total_estimado ?? 0) });
  };

  if (listo) {
    return (
      <main className={f.listo}>
        <CircleCheck size={56} aria-hidden="true" />
        <h1>Recogida agendada</h1>
        <p>Guarda este código. Te escribimos por WhatsApp para confirmar la hora.</p>
        <strong>{listo.codigo}</strong>
        <p>
          {m.q} envíos · {copFormatter(listo.total)}
        </p>
        <button type="button" className={f.seguir} onClick={() => navigate('/logistica')}>
          Listo
        </button>
      </main>
    );
  }

  return (
    <form className={f.pagina} onSubmit={(e) => void agendar(e)} noValidate>
      <header className={f.cabeza}>
        {m.p1 ? (
          <Link to="/logistica" aria-label="Volver">
            <ArrowLeft size={20} aria-hidden="true" />
          </Link>
        ) : (
          <button type="button" onClick={m.ir1} aria-label="Volver al paso anterior">
            <ArrowLeft size={20} aria-hidden="true" />
          </button>
        )}
        <h1>Distribución masiva</h1>
        <span>{m.pasoT}</span>
        <Ajustes movil />
      </header>

      <div className={f.cuerpo}>
        {m.p1 ? (
          <>
            <div className={f.cantidad}>
              <div>
                <p>¿Cuántos paquetes?</p>
                <div>
                  <button type="button" aria-label="Menos" onClick={m.menos}>
                    <Minus size={18} aria-hidden="true" />
                  </button>
                  <b>{m.q}</b>
                  <button type="button" aria-label="Más" onClick={m.mas}>
                    <Plus size={18} aria-hidden="true" />
                  </button>
                </div>
              </div>
              <img src={img_f56f6ab7} alt="" />
            </div>
            <input
              type="range"
              min="1"
              max="60"
              value={m.sl}
              onChange={m.set}
              aria-label="Cantidad de paquetes"
              className={f.deslizar}
            />
            <div role="group" aria-label="Precio por volumen" className={f.escalas}>
              {m.esc.map((e: { r: string; p: string; on: boolean; pick: () => void }) => (
                <button key={e.r} type="button" onClick={e.pick} aria-pressed={e.on}>
                  <small>{e.r}</small>
                  <b>{e.p}</b>
                </button>
              ))}
            </div>
            <p className={f.titulo}>¿Cuándo pasamos?</p>
            <div className={f.opciones}>
              {m.dias.map((x: { n: string; on: boolean; pick: () => void }) => (
                <button key={x.n} type="button" onClick={x.pick} aria-pressed={x.on}>
                  {x.n}
                </button>
              ))}
            </div>
            {m.dia === 'Otro día' ? (
              <label className={f.campo}>
                Fecha
                <input
                  type="date"
                  min={fecha(0)}
                  max={fecha(30)}
                  value={d.dia}
                  onChange={poner('dia')}
                />
              </label>
            ) : null}
            <div className={f.opciones}>
              {m.franjas.map((x: { n: string; d: string; on: boolean; pick: () => void }) => (
                <button key={x.n} type="button" onClick={x.pick} aria-pressed={x.on}>
                  {x.n}
                  <small>{x.d}</small>
                </button>
              ))}
            </div>
          </>
        ) : (
          <div className={f.datos}>
            <label className={f.campo}>
              Tu negocio
              <input
                value={d.negocio}
                onChange={poner('negocio')}
                autoComplete="organization"
                placeholder="Nombre del comercio"
              />
            </label>
            <label className={f.campo}>
              Tu nombre
              <input
                value={d.contacto}
                onChange={poner('contacto')}
                autoComplete="name"
                placeholder="Quién nos atiende"
              />
            </label>
            <CampoCelular
              oscuro
              etiqueta="Tu WhatsApp"
              value={d.celular}
              onChange={(v) => poner('celular')({ target: { value: v } })}
            />
            <label className={f.campo}>
              NIT (opcional)
              <input
                value={d.nit}
                onChange={poner('nit')}
                inputMode="numeric"
                placeholder="Si tienes"
              />
            </label>
            <label className={f.campo} data-ancho>
              Recogemos en
              <input
                value={d.recogida}
                onChange={poner('recogida')}
                autoComplete="street-address"
                placeholder="Dirección y barrio"
              />
            </label>
            <label className={f.campo} data-ancho>
              ¿Qué repartimos?
              <input
                value={d.detalle}
                onChange={poner('detalle')}
                placeholder="Ropa, comida, repuestos…"
              />
            </label>
            <label className={f.campo} data-ancho>
              Destinos, uno por línea (opcional)
              <textarea
                rows={4}
                value={d.destinos}
                onChange={poner('destinos')}
                placeholder={'Cra 3 #2-10, Centro\nBellavista'}
              />
            </label>
          </div>
        )}
      </div>

      <section className={f.resumen} aria-label="Resumen">
        <p>
          {m.q} por {m.unidad}
        </p>
        <strong>{m.total}</strong>
        <span className={f.ahorro}>{m.ahorro}</span>
        <p className={f.nota}>Pagas cuando recogemos.</p>
        {m.p1 ? null : autorizo.nodo}
        {error ? (
          <p role="alert" className={f.error}>
            {error}
          </p>
        ) : null}
        <button type="submit" className={f.seguir} disabled={enviando}>
          {m.p1 ? 'Seguir' : enviando ? 'Agendando…' : 'Agendar recogida'}
        </button>
      </section>
    </form>
  );
}
