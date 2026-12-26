import { caliCrearEncomienda } from '@domix/api';
import { copFormatter, normTel, telefonoValido } from '@domix/core';
import { CampoCelular } from '@domix/ui';
import { ArrowLeft, ArrowUpDown, CircleCheck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import f from '../lib/Cotizador.module.css';
import { Ajustes } from '../lib/Ajustes';
import { useCaliEncomiendaLogic } from './CaliEncomienda.logic';
import { useAutorizo } from '../legal/useAutorizo';

const TAMANOS = [
  { n: 'Sobre', d: '2 kg', m: ['25', '20', '10', '2'] },
  { n: 'Mediana', d: '8 kg', m: ['40', '30', '25', '8'] },
  { n: 'Grande', d: '18 kg', m: ['60', '45', '40', '18'] },
] as const;

/** Paquete Buenaventura ⇄ Cali: medidas y precio primero, quién envía y recibe después. */
export function CaliEncomienda() {
  const navigate = useNavigate();
  const v = useCaliEncomiendaLogic();
  const [paso, setPaso] = useState<1 | 2>(1);
  const [aCali, setACali] = useState(true);
  const [d, setD] = useState(() => ({
    envia: localStorage.getItem('domix_cliente_nombre') ?? '',
    celEnvia: localStorage.getItem('domix_cliente_phone') ?? '',
    recogida: '',
    recibe: '',
    celRecibe: '',
    entrega: '',
    contenido: '',
  }));
  const poner = (k: keyof typeof d) => (e: { target: { value: string } }) =>
    setD((x) => ({ ...x, [k]: e.target.value }));
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const autorizo = useAutorizo('encomienda');
  const [listo, setListo] = useState<{ guia: string; codigo: string; tarifa: number } | null>(null);
  const medir = (m: readonly string[]) =>
    [v.set_l, v.set_a, v.set_n, v.set_kg].forEach((set, i) => set({ target: { value: m[i] } }));

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (paso === 1) {
      setPaso(2);
      return;
    }
    if (d.envia.trim().length < 2 || d.recibe.trim().length < 2)
      return setError('Escribe quién envía y quién recibe.');
    if (!telefonoValido(d.celEnvia) || !telefonoValido(d.celRecibe))
      return setError('Revisa los dos celulares.');
    if (d.recogida.trim().length < 5 || d.entrega.trim().length < 5)
      return setError('Escribe las dos direcciones completas.');
    if (d.contenido.trim().length < 4) return setError('Describe qué envías.');
    setError(null);
    const falta = autorizo.revisar();
    if (falta) return setError(falta);
    autorizo.guardar({ telefono: normTel(d.celEnvia) });
    setEnviando(true);
    const r = await caliCrearEncomienda({
      tipo_ruta: aCali ? 'enviar_a_cali' : 'traer_de_cali',
      remitente_nombre: d.envia.trim(),
      remitente_telefono: normTel(d.celEnvia),
      destinatario_nombre: d.recibe.trim(),
      destinatario_telefono: normTel(d.celRecibe),
      direccion_recogida: d.recogida.trim(),
      direccion_entrega: d.entrega.trim(),
      descripcion_paquete: d.contenido.trim(),
      largo_cm: v.l,
      alto_cm: v.a,
      ancho_cm: v.n,
      peso_kg: v.kg,
      declarado_valor: v.dec,
    });
    setEnviando(false);
    const x = r.data as { id?: number; codigo_entrega?: string; tarifa?: number } | null;
    if (r.error || !x?.id) {
      return setError(r.error?.message ?? 'No pudimos registrar tu envío. Intenta de nuevo.');
    }
    setListo({ guia: `ENC-${x.id}`, codigo: x.codigo_entrega ?? '', tarifa: Number(x.tarifa) });
  };

  if (listo) {
    return (
      <main className={f.listo}>
        <CircleCheck size={56} aria-hidden="true" />
        <h1>Envío registrado</h1>
        <p>Guía {listo.guia}</p>
        {listo.codigo ? (
          <>
            <strong>{listo.codigo}</strong>
            <p>Código de entrega. Compártelo solo con quien recibe.</p>
          </>
        ) : null}
        <p>
          Pagas {copFormatter(listo.tarifa)} al entregar el paquete. Te escribimos por WhatsApp para
          recogerlo.
        </p>
        <button type="button" className={f.seguir} onClick={() => navigate('/logistica')}>
          Listo
        </button>
      </main>
    );
  }

  const [origen, destino] = aCali ? ['Buenaventura', 'Cali'] : ['Cali', 'Buenaventura'];
  const medida = (texto: string, valor: string | number, set: (e: never) => void, u: string) => (
    <label className={f.campo}>
      {texto} ({u})
      <input
        type="number"
        inputMode="decimal"
        min="0.1"
        step="any"
        value={valor}
        onChange={set as never}
      />
    </label>
  );

  return (
    <form className={f.pagina} onSubmit={(e) => void enviar(e)} noValidate>
      <header className={f.cabeza}>
        {paso === 1 ? (
          <Link to="/logistica" aria-label="Volver">
            <ArrowLeft size={20} aria-hidden="true" />
          </Link>
        ) : (
          <button type="button" onClick={() => setPaso(1)} aria-label="Volver al paso anterior">
            <ArrowLeft size={20} aria-hidden="true" />
          </button>
        )}
        <h1>Paquete a {destino}</h1>
        <span>{paso} de 2</span>
        <Ajustes movil />
      </header>

      <div className={f.cuerpo}>
        {paso === 1 ? (
          <>
            <div className={f.caja}>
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
                <path d={v.som} fill="#050506" opacity=".35" />
                <path d={v.izq} fill="url(#t2)" />
                <path d={v.der} fill="url(#t3)" />
                <path d={v.top} fill="url(#t1)" />
                <path d={v.cinta} fill="#A9C48F" />
                <path d={v.cin2} fill="#86A36C" />
                <path d={v.eti} fill="#FBF7EF" />
              </svg>
              <span>{v.dl} cm</span>
              <span>{v.kgT}</span>
            </div>
            <div role="group" aria-label="Tamaños frecuentes" className={f.opciones}>
              {TAMANOS.map((t) => (
                <button
                  key={t.n}
                  type="button"
                  onClick={() => medir(t.m)}
                  aria-pressed={[v.l, v.a, v.n, v.kg].map(String).join() === t.m.join()}
                >
                  {t.n}
                  <small>{t.d}</small>
                </button>
              ))}
            </div>
            <div className={f.medidas}>
              {medida('Largo', v.l, v.set_l, 'cm')}
              {medida('Alto', v.a, v.set_a, 'cm')}
              {medida('Ancho', v.n, v.set_n, 'cm')}
              {medida('Peso', v.kg, v.set_kg, 'kg')}
              <label className={f.campo} data-doble>
                ¿Cuánto vale? (COP)
                <input
                  type="number"
                  inputMode="numeric"
                  min="0"
                  step="10000"
                  value={v.dec}
                  onChange={v.set_dec}
                />
              </label>
            </div>
            <button type="button" className={f.sentido} onClick={() => setACali(!aCali)}>
              <span>
                {origen} → {destino}
              </span>
              <ArrowUpDown size={18} aria-hidden="true" /> Cambiar sentido
            </button>
          </>
        ) : (
          <div className={f.datos}>
            <label className={f.campo}>
              Quién envía
              <input
                value={d.envia}
                onChange={poner('envia')}
                autoComplete="name"
                placeholder="Nombre y apellido"
              />
            </label>
            <CampoCelular
              oscuro
              etiqueta="Celular de quien envía"
              value={d.celEnvia}
              onChange={(x) => poner('celEnvia')({ target: { value: x } })}
            />
            <label className={f.campo} data-ancho>
              Recogemos en {origen}
              <input
                value={d.recogida}
                onChange={poner('recogida')}
                placeholder="Dirección y barrio"
              />
            </label>
            <label className={f.campo}>
              Quién recibe
              <input value={d.recibe} onChange={poner('recibe')} placeholder="Nombre y apellido" />
            </label>
            <CampoCelular
              oscuro
              etiqueta="Celular de quien recibe"
              value={d.celRecibe}
              onChange={(x) => poner('celRecibe')({ target: { value: x } })}
            />
            <label className={f.campo} data-ancho>
              Entregamos en {destino}
              <input
                value={d.entrega}
                onChange={poner('entrega')}
                placeholder="Dirección y barrio"
              />
            </label>
            <label className={f.campo} data-ancho>
              ¿Qué envías?
              <input
                value={d.contenido}
                onChange={poner('contenido')}
                placeholder="Ropa, documentos, repuestos…"
              />
            </label>
          </div>
        )}
      </div>

      <section className={f.resumen} aria-label="Resumen">
        <dl>
          <div>
            <dt>Salida a {destino}</dt>
            <dd>$26.000</dd>
          </div>
          <div>
            <dt>Espacio que ocupa</dt>
            <dd>{v.vol}</dd>
          </div>
          <div>
            <dt>Respaldo del valor (1%)</dt>
            <dd>{v.seg}</dd>
          </div>
        </dl>
        <p>Total</p>
        <strong>{v.total}</strong>
        <p className={f.nota}>Pagas al entregar el paquete.</p>
        {paso === 2 ? autorizo.nodo : null}
        {error ? (
          <p role="alert" className={f.error}>
            {error}
          </p>
        ) : null}
        <button type="submit" className={f.seguir} disabled={enviando}>
          {paso === 1 ? 'Seguir' : enviando ? 'Registrando…' : 'Registrar envío'}
        </button>
      </section>
    </form>
  );
}
