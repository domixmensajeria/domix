import { crearEntregaMasiva } from '@domix/api';
import { copFormatter, normTel, telefonoValido } from '@domix/core';
import { fuenteMapa } from '@domix/api/fuente-mapa';
import { CampoCelular } from '@domix/ui';
import { DireccionMapa, type Lugar } from '@domix/ui/direccion-mapa';
import { CircleCheck, Minus, Plus, X } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Asistente, estilosAsistente as s, FotoPaso, Opciones, type Foto } from '../lib/Asistente';
import f from '../lib/Cotizador.module.css';
import { usePasoHistoria } from '../lib/usePasoHistoria';
import { useAutorizo } from '../legal/useAutorizo';
import { useMasivaLogic } from './Masiva.logic';

const FRANJA = ['manana', 'tarde', 'todo_el_dia'] as const;
const TOTAL = 6;
const FUENTE = fuenteMapa('buenaventura');
const FOTOS: readonly Foto[] = [
  ['tienda', '50% 20%'],
  ['equipo', '50% 42%'],
  ['encomienda', '50% 24%'],
  ['empaque', '50% 18%'],
  ['entrega-sol', '50% 24%'],
  ['bodega', '50% 14%'],
];
const fecha = (sumar: number) => {
  const d = new Date();
  d.setDate(d.getDate() + sumar);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
type Boton = { n: string; d?: string; on: boolean; pick: () => void };

/** Distribución masiva, una pregunta por pantalla. */
export function Masiva() {
  const navigate = useNavigate();
  const m = useMasivaLogic();
  const [paso, ir] = usePasoHistoria(TOTAL);
  const [d, setD] = useState(() => ({
    negocio: '',
    contacto: localStorage.getItem('domix_cliente_nombre') ?? '',
    celular: localStorage.getItem('domix_cliente_phone') ?? '',
    detalle: '',
    dia: fecha(2),
  }));
  const poner = (k: keyof typeof d) => (e: { target: { value: string } }) =>
    setD((x) => ({ ...x, [k]: e.target.value }));
  const [recogida, setRecogida] = useState<Lugar>({ texto: '', punto: null });
  const [destinos, setDestinos] = useState<Lugar[]>([]);
  const [otro, setOtro] = useState<Lugar>({ texto: '', punto: null });
  const agregar = (l: Lugar) => {
    if (l.texto.trim().length < 4) return;
    setDestinos((v) => (v.some((x) => x.texto === l.texto) ? v : [...v, l]));
    setOtro({ texto: '', punto: null });
  };
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const autorizo = useAutorizo('masiva');
  const [listo, setListo] = useState<{ codigo: string; total: number } | null>(null);

  const agendar = async () => {
    const falta = autorizo.revisar();
    if (falta) return setError(falta);
    autorizo.guardar({ telefono: normTel(d.celular) });
    setEnviando(true);
    const r = await crearEntregaMasiva({
      nombre_comercio: d.negocio.trim(),
      contacto_nombre: d.contacto.trim(),
      telefono: normTel(d.celular),
      nit_o_doc: '',
      direccion_recogida: recogida.texto.trim(),
      descripcion_carga: d.detalle.trim(),
      cantidad_unidades: m.q,
      fecha_programada: m.dia === 'Hoy' ? fecha(0) : m.dia === 'Mañana' ? fecha(1) : d.dia,
      franja_horaria: FRANJA[m.franja],
      // Lo que quedó escrito sin tocar «Agregar» también cuenta.
      destinos: [...destinos, otro].map((x) => x.texto.trim()).filter((x) => x.length > 3),
    });
    setEnviando(false);
    const x = r.data as {
      ok?: boolean;
      error?: string;
      codigo?: string;
      total_estimado?: number;
    } | null;
    if (r.error || !x?.ok || !x.codigo)
      return setError(x?.error ?? 'No pudimos agendar la recogida. Intenta de nuevo.');
    setListo({ codigo: x.codigo, total: Number(x.total_estimado ?? 0) });
  };
  const seguir = () => {
    setError(null);
    if (paso === 3) {
      if (recogida.texto.trim().length < 4) return setError('Escribe dónde recogemos.');
    } else if (paso === 4) {
      if (d.detalle.trim().length < 3) return setError('Cuéntanos qué vamos a repartir.');
    } else if (paso === 6) {
      if (d.negocio.trim().length < 2) return setError('Escribe el nombre de tu negocio.');
      if (!telefonoValido(d.celular)) return setError('Revisa tu celular.');
      return void agendar();
    }
    ir(paso + 1);
  };

  if (listo)
    return (
      <main className={f.listo}>
        <CircleCheck size={56} aria-hidden="true" />
        <h1>Recogida agendada</h1>
        <p>Guarda este código. Te escribimos por WhatsApp para confirmar la hora.</p>
        <strong>{listo.codigo}</strong>
        <p>
          {m.q} envíos · {copFormatter(listo.total)}
        </p>
        <button type="button" className={f.seguir} onClick={() => navigate('/')}>
          Listo
        </button>
      </main>
    );

  const TITULO = [
    '¿Cuántos paquetes?',
    '¿Cuándo pasamos?',
    '¿Dónde recogemos?',
    '¿Qué repartimos?',
    '¿A dónde van?',
    '¿Con quién hablamos?',
  ];
  const botones = (etiqueta: string, lista: Boton[]) => (
    <Opciones
      etiqueta={etiqueta}
      valor={lista.find((x) => x.on)?.n ?? null}
      opciones={lista.map((x) => ({ id: x.n, nombre: x.n, ...(x.d ? { nota: x.d } : {}) }))}
      onElegir={(n) => lista.find((x) => x.n === n)?.pick()}
    />
  );
  return (
    <Asistente
      titulo={TITULO[paso - 1]!}
      {...(paso === 5 ? { ayuda: 'Agrégalas una por una. Si no las tienes, sigue.' } : {})}
      paso={paso}
      total={TOTAL}
      fotos={FOTOS}
      onVolver={() => (paso === 1 ? navigate('/') : navigate(-1))}
      accion={{
        texto: enviando ? 'Un momento…' : paso === TOTAL ? 'Agendar recogida' : 'Continuar',
        onClick: seguir,
        disabled: enviando,
      }}
      resumen={{ titulo: m.total, texto: `${m.q} por ${m.unidad}` }}
      lado={
        <div className={s.foto}>
          <FotoPaso fotos={FOTOS} paso={paso} />
          <h2>Distribución masiva</h2>
          <dl>
            <div>
              <dt>Paquetes</dt>
              <dd>
                {m.q} por {m.unidad}
              </dd>
            </div>
            <div>
              <dt>Ahorro</dt>
              <dd>{m.ahorro}</dd>
            </div>
            <div>
              <dt>Pago</dt>
              <dd>Cuando recogemos</dd>
            </div>
          </dl>
          <strong>{m.total}</strong>
        </div>
      }
    >
      {paso === 1 ? (
        <>
          <div className={f.cantidad}>
            <div>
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
        </>
      ) : paso === 2 ? (
        <>
          {botones('Día', m.dias)}
          {m.dia === 'Otro día' ? (
            <label className={s.campo}>
              <span>Fecha</span>
              <input
                type="date"
                min={fecha(0)}
                max={fecha(30)}
                value={d.dia}
                onChange={poner('dia')}
              />
            </label>
          ) : null}
          {botones('Hora', m.franjas)}
        </>
      ) : paso === 3 ? (
        <DireccionMapa
          etiqueta="Recogemos en"
          lugar={recogida}
          onCambiar={setRecogida}
          fuente={FUENTE}
        />
      ) : paso === 4 ? (
        <label className={s.campo}>
          <span>Qué repartimos</span>
          <input
            value={d.detalle}
            onChange={poner('detalle')}
            placeholder="Ropa, comida, repuestos…"
          />
        </label>
      ) : paso === 5 ? (
        <>
          <DireccionMapa
            etiqueta={`Entrega ${destinos.length + 1}`}
            lugar={otro}
            onCambiar={(l) => (l.punto && l.texto !== 'Punto en el mapa' ? agregar(l) : setOtro(l))}
            fuente={FUENTE}
            otros={destinos.flatMap((x) => (x.punto ? [x.punto] : []))}
          />
          {otro.texto.trim().length > 3 ? (
            <div className={s.atajos}>
              <button type="button" onClick={() => agregar(otro)}>
                Agregar «{otro.texto.trim()}»
              </button>
            </div>
          ) : null}
          {destinos.length ? (
            <ol className={f.destinos}>
              {destinos.map((x) => (
                <li key={x.texto}>
                  <span>{x.texto}</span>
                  <button
                    type="button"
                    aria-label={`Quitar ${x.texto}`}
                    onClick={() => setDestinos(destinos.filter((y) => y !== x))}
                  >
                    <X size={16} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ol>
          ) : null}
        </>
      ) : (
        <>
          <label className={s.campo}>
            <span>Tu negocio</span>
            <input
              value={d.negocio}
              onChange={poner('negocio')}
              autoComplete="organization"
              placeholder="Nombre del comercio"
            />
          </label>
          <label className={s.campo}>
            <span>Tu nombre</span>
            <input
              value={d.contacto}
              onChange={poner('contacto')}
              autoComplete="name"
              placeholder="Quién nos atiende"
            />
          </label>
          <CampoCelular
            etiqueta="Tu WhatsApp"
            value={d.celular}
            onChange={(v) => poner('celular')({ target: { value: v } })}
          />
          {autorizo.nodo}
        </>
      )}
      {error ? (
        <p role="alert" className={s.error}>
          {error}
        </p>
      ) : null}
    </Asistente>
  );
}
