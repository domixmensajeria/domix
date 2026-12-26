import { caliCrearEncomienda } from '@domix/api';
import { copFormatter, normTel, telefonoValido } from '@domix/core';
import { fuenteMapa } from '@domix/api/fuente-mapa';
import { CampoCelular } from '@domix/ui';
import { DireccionMapa, type Lugar } from '@domix/ui/direccion-mapa';
import { CircleCheck } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Asistente, estilosAsistente as s, FotoPaso, Opciones, type Foto } from '../lib/Asistente';
import f from '../lib/Cotizador.module.css';
import { usePasoHistoria } from '../lib/usePasoHistoria';
import { useAutorizo } from '../legal/useAutorizo';
import { useCaliEncomiendaLogic } from './CaliEncomienda.logic';

const TAMANOS = [
  { id: 'Sobre', nota: 'Hasta 2 kg', m: ['25', '20', '10', '2'] },
  { id: 'Mediana', nota: 'Hasta 8 kg', m: ['40', '30', '25', '8'] },
  { id: 'Grande', nota: 'Hasta 18 kg', m: ['60', '45', '40', '18'] },
] as const;
const TOTAL = 6;
const FOTOS: readonly Foto[] = [
  ['medir', '50% 18%'],
  ['empaque', '50% 18%'],
  ['tienda', '50% 20%'],
  ['reparto', '50% 22%'],
  ['encomienda', '50% 24%'],
  ['entrega-puerta', '60% 24%'],
];

/** Paquete Buenaventura ⇄ Cali, una pregunta por pantalla. */
export function CaliEncomienda() {
  const navigate = useNavigate();
  const v = useCaliEncomiendaLogic();
  const [paso, ir] = usePasoHistoria(TOTAL);
  const [aCali, setACali] = useState(true);
  const [medidas, setMedidas] = useState(false);
  const [d, setD] = useState(() => ({
    envia: localStorage.getItem('domix_cliente_nombre') ?? '',
    celEnvia: localStorage.getItem('domix_cliente_phone') ?? '',
    recibe: '',
    celRecibe: '',
    contenido: '',
  }));
  const poner = (k: keyof typeof d) => (e: { target: { value: string } }) =>
    setD((x) => ({ ...x, [k]: e.target.value }));
  const [recogida, setRecogida] = useState<Lugar>({ texto: '', punto: null });
  const [entrega, setEntrega] = useState<Lugar>({ texto: '', punto: null });
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const autorizo = useAutorizo('encomienda');
  const [listo, setListo] = useState<{ guia: string; codigo: string; tarifa: number } | null>(null);
  const [origen, destino] = aCali ? ['Buenaventura', 'Cali'] : ['Cali', 'Buenaventura'];
  const elegido = TAMANOS.find((t) => [v.l, v.a, v.n, v.kg].map(String).join() === t.m.join());

  const registrar = async () => {
    const falta = autorizo.revisar();
    if (falta) return setError(falta);
    autorizo.guardar({ telefono: normTel(d.celEnvia) });
    localStorage.setItem('domix_cliente_nombre', d.envia.trim());
    localStorage.setItem('domix_cliente_phone', normTel(d.celEnvia));
    setEnviando(true);
    const r = await caliCrearEncomienda({
      tipo_ruta: aCali ? 'enviar_a_cali' : 'traer_de_cali',
      remitente_nombre: d.envia.trim(),
      remitente_telefono: normTel(d.celEnvia),
      destinatario_nombre: d.recibe.trim(),
      destinatario_telefono: normTel(d.celRecibe),
      direccion_recogida: recogida.texto.trim(),
      direccion_entrega: entrega.texto.trim(),
      descripcion_paquete: d.contenido.trim(),
      largo_cm: v.l,
      alto_cm: v.a,
      ancho_cm: v.n,
      peso_kg: v.kg,
      declarado_valor: v.dec,
    });
    setEnviando(false);
    const x = r.data as { id?: number; codigo_entrega?: string; tarifa?: number } | null;
    if (r.error || !x?.id)
      return setError(r.error?.message ?? 'No pudimos registrar tu envío. Intenta de nuevo.');
    setListo({ guia: `ENC-${x.id}`, codigo: x.codigo_entrega ?? '', tarifa: Number(x.tarifa) });
  };
  const seguir = () => {
    setError(null);
    if (paso === 2) {
      if (d.contenido.trim().length < 4) return setError('Escribe qué envías.');
    } else if (paso === 3) {
      if (d.envia.trim().length < 2) return setError('Escribe quién envía.');
      if (!telefonoValido(d.celEnvia)) return setError('Revisa el celular de quien envía.');
    } else if (paso === 4) {
      if (recogida.texto.trim().length < 5) return setError('Escribe la dirección completa.');
    } else if (paso === 5) {
      if (d.recibe.trim().length < 2) return setError('Escribe quién recibe.');
      if (!telefonoValido(d.celRecibe)) return setError('Revisa el celular de quien recibe.');
    } else if (paso === 6) {
      if (entrega.texto.trim().length < 5) return setError('Escribe la dirección completa.');
      return void registrar();
    }
    ir(paso + 1);
  };

  if (listo)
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
        <button type="button" className={f.seguir} onClick={() => navigate('/')}>
          Listo
        </button>
      </main>
    );

  const campo = (
    etiqueta: string,
    k: keyof typeof d,
    placeholder: string,
    autoComplete?: string,
  ) => (
    <label className={s.campo}>
      <span>{etiqueta}</span>
      <input
        value={d[k]}
        onChange={poner(k)}
        placeholder={placeholder}
        {...(autoComplete ? { autoComplete } : {})}
      />
    </label>
  );
  const medida = (texto: string, valor: string | number, set: (e: never) => void) => (
    <label className={s.campo}>
      <span>{texto}</span>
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
  const TITULO = [
    '¿Qué tan grande es?',
    '¿Qué envías?',
    '¿Quién envía?',
    '¿Dónde lo recogemos?',
    '¿Quién recibe?',
    '¿A dónde lo llevamos?',
  ];
  return (
    <Asistente
      titulo={TITULO[paso - 1]!}
      paso={paso}
      total={TOTAL}
      fotos={FOTOS}
      onVolver={() => (paso === 1 ? navigate('/') : navigate(-1))}
      accion={{
        texto: enviando ? 'Un momento…' : paso === TOTAL ? 'Registrar envío' : 'Continuar',
        onClick: seguir,
        disabled: enviando,
      }}
      resumen={{ titulo: v.total, texto: 'Pagas al entregarlo' }}
      lado={
        <div className={s.foto}>
          <FotoPaso fotos={FOTOS} paso={paso} />
          <h2>Paquete a {destino}</h2>
          <dl>
            <div>
              <dt>Medidas</dt>
              <dd>
                {v.dl} cm, {v.kgT}
              </dd>
            </div>
            <div>
              <dt>Salida</dt>
              <dd>$26.000</dd>
            </div>
            <div>
              <dt>Espacio</dt>
              <dd>{v.vol}</dd>
            </div>
            <div>
              <dt>Respaldo</dt>
              <dd>{v.seg}</dd>
            </div>
          </dl>
          <strong>{v.total}</strong>
        </div>
      }
    >
      {paso === 1 ? (
        <>
          <Opciones
            etiqueta="Hacia dónde"
            valor={aCali ? 'Cali' : 'Buenaventura'}
            opciones={[
              { id: 'Cali', nombre: 'A Cali' },
              { id: 'Buenaventura', nombre: 'A Buenaventura' },
            ]}
            onElegir={(x) => setACali(x === 'Cali')}
          />
          <Opciones
            etiqueta="Tamaño"
            valor={elegido?.id ?? null}
            opciones={TAMANOS.map((t) => ({ id: t.id, nombre: t.id, nota: t.nota }))}
            onElegir={(id) => {
              const m = TAMANOS.find((t) => t.id === id)!.m;
              [v.set_l, v.set_a, v.set_n, v.set_kg].forEach((set, i) =>
                set({ target: { value: m[i] } }),
              );
            }}
          />
          {medidas || !elegido ? (
            <div className={s.par}>
              {medida('Largo (cm)', v.l, v.set_l)}
              {medida('Alto (cm)', v.a, v.set_a)}
              {medida('Ancho (cm)', v.n, v.set_n)}
              {medida('Peso (kg)', v.kg, v.set_kg)}
            </div>
          ) : (
            <button type="button" className={s.enlace} onClick={() => setMedidas(true)}>
              Escribir las medidas exactas
            </button>
          )}
        </>
      ) : paso === 2 ? (
        <>
          {campo('Contenido', 'contenido', 'Ropa, documentos, repuestos…')}
          <label className={s.fila}>
            <span>
              <b>¿Cuánto vale?</b>
              <small>Si se pierde, respondemos hasta este valor</small>
            </span>
            <input
              inputMode="numeric"
              aria-label="Valor declarado"
              value={copFormatter(Number(v.dec) || 0)}
              onChange={(e) =>
                v.set_dec({ target: { value: e.target.value.replace(/\D/g, '').slice(0, 8) } })
              }
            />
          </label>
        </>
      ) : paso === 3 ? (
        <>
          {campo('Nombre', 'envia', 'Nombre y apellido', 'name')}
          <CampoCelular
            etiqueta="Celular"
            value={d.celEnvia}
            onChange={(x) => poner('celEnvia')({ target: { value: x } })}
          />
        </>
      ) : paso === 4 ? (
        <DireccionMapa
          key={origen}
          etiqueta={`Recogemos en ${origen}`}
          lugar={recogida}
          onCambiar={setRecogida}
          fuente={fuenteMapa(origen === 'Cali' ? 'cali' : 'buenaventura')}
          alto={230}
        />
      ) : paso === 5 ? (
        <>
          {campo('Nombre', 'recibe', 'Nombre y apellido')}
          <CampoCelular
            etiqueta="Celular"
            value={d.celRecibe}
            onChange={(x) => poner('celRecibe')({ target: { value: x } })}
          />
        </>
      ) : (
        <>
          <DireccionMapa
            key={destino}
            etiqueta={`Entregamos en ${destino}`}
            lugar={entrega}
            onCambiar={setEntrega}
            fuente={fuenteMapa(destino === 'Cali' ? 'cali' : 'buenaventura')}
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
