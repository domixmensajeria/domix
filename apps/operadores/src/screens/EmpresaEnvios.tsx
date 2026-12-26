import { empresaDespachoCancelar, empresaDespachoCrear } from '@domix/api/empresa';
import { copFormatter, telefonoValido } from '@domix/core';
import { fuenteMapa } from '@domix/api/fuente-mapa';
import { DireccionMapa, type Lugar } from '@domix/ui/direccion-mapa';
import { appUrl } from '@domix/core/links';
import { sonar, useDomixFeedback } from '@domix/ui';
import { useLlamar } from '@domix/ui/llamada';
import {
  ArrowRight,
  Check,
  ExternalLink,
  FileText,
  MessageCircle,
  Phone,
  Plus,
  Truck,
} from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import s from '../lib/app.module.css';
import { diaCorto, EMPAQUES, PASOS_ENVIO, useEmpresa } from '../lib/empresa';
import { Escena, type Toma } from '../lib/Escena';
import { Marco } from '../lib/Marco';
import { Cantidad, Pasos } from '../lib/Pasos';
import e from './Empresa.module.css';
import { Elegir } from './EmpresaCajas';

/** Verificación pública de facturas de la DIAN. */
const DIAN = 'https://catalogo-vpfe.dian.gov.co/document/searchqr?documentkey=';

/** Ventas que Domix empaca y entrega. */
export function EmpresaEnvios() {
  const { datos, cargar } = useEmpresa();
  const { openModal, toast } = useDomixFeedback();
  const navigate = useNavigate();
  const llamar = useLlamar();
  const [ver, setVer] = useState<string>('curso');
  const todos = datos?.despachos ?? [];
  const cerrado = (x: string) => x === 'entregado' || x === 'cancelado';
  const lista = todos.filter((d) => cerrado(d.estado) === (ver === 'listos'));
  const cancelar = (codigo: string) =>
    openModal({
      title: '¿Cancelar este envío?',
      subtitle: 'Las unidades vuelven a tu inventario.',
      danger: true,
      confirmLabel: 'Sí, cancelar',
      onConfirm: async () => {
        const { data } = await empresaDespachoCancelar(codigo);
        if (!data?.ok) throw new Error(data?.error ?? 'No se pudo cancelar.');
        await cargar();
        toast('Envío cancelado.', 'info');
      },
    });
  return (
    <Marco>
      <div role="main" className={s.hoja}>
        <div className={s.fila}>
          <h1 className={s.titulo}>Envíos</h1>
          <button
            type="button"
            className={`${s.boton2} ${e.corto}`}
            onClick={() => navigate('/empresa/envios/nuevo')}
          >
            <Plus size={19} aria-hidden="true" /> Envío
          </button>
        </div>
        <Elegir
          etiqueta="Ver"
          valor={ver}
          opciones={[
            ['curso', `En curso (${todos.filter((d) => !cerrado(d.estado)).length})`],
            ['listos', 'Terminados'],
          ]}
          onElegir={setVer}
        />
        {datos && !lista.length ? <p className={s.suave}>Nada por aquí todavía.</p> : null}
        <div className={e.envios}>
          {lista.map((d) => {
            const n = PASOS_ENVIO.findIndex((p) => p.id === d.estado);
            return (
              <article key={d.codigo} className={s.caja}>
                <div className={s.fila}>
                  <b>{d.destinatario}</b>
                  <span className={s.dato} data-gris={d.estado === 'entregado' ? undefined : true}>
                    {PASOS_ENVIO[n]?.n ?? 'Cancelado'}
                  </span>
                </div>
                {n >= 0 ? (
                  <ol className={e.avance} aria-hidden="true">
                    {PASOS_ENVIO.map((p, i) => (
                      <li key={p.id} data-hecho={i <= n || undefined} />
                    ))}
                  </ol>
                ) : null}
                <p>
                  {d.direccion}, {d.ciudad}
                </p>
                <p className={s.suave}>
                  {d.items.map((i) => `${i.cantidad} ${i.nombre}`).join(', ')}
                </p>
                <small>
                  {d.codigo}
                  {d.externo ? `, pedido ${d.externo}` : ''}, {diaCorto(d.creado_at)}
                </small>
                <div className={e.acciones}>
                  {d.seguimiento ? (
                    <a
                      href={appUrl('cliente', `/seguimiento/${d.seguimiento}`)}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <Truck size={16} aria-hidden="true" /> Ver en el mapa
                    </a>
                  ) : null}
                  {d.seguimiento && d.estado === 'en_camino' ? (
                    <>
                      <button type="button" onClick={() => navigate(`/chat/N:${d.seguimiento}`)}>
                        <MessageCircle size={16} aria-hidden="true" /> Escribir al repartidor
                      </button>
                      {llamar ? (
                        <button type="button" onClick={() => llamar(`N:${d.seguimiento}`)}>
                          <Phone size={16} aria-hidden="true" /> Llamar
                        </button>
                      ) : null}
                    </>
                  ) : null}
                  {d.factura?.cufe ? (
                    <a href={`${DIAN}${d.factura.cufe}`} target="_blank" rel="noreferrer">
                      <ExternalLink size={16} aria-hidden="true" /> Factura{' '}
                      {d.factura.numero ?? 'DIAN'}
                    </a>
                  ) : d.factura?.numero ? (
                    <span>
                      <FileText size={16} aria-hidden="true" /> Factura {d.factura.numero}
                    </span>
                  ) : null}
                  {d.estado === 'nuevo' || d.estado === 'empacado' ? (
                    <button type="button" onClick={() => cancelar(d.codigo)}>
                      Cancelar
                    </button>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
        <Escena de="entregas" />
      </div>
    </Marco>
  );
}

const FOTOS: readonly Toma[] = [
  ['bodega', '50% 12%'],
  ['entrega-puerta', '60% 24%'],
  ['reparto', '50% 22%'],
  ['empaque', '50% 18%'],
];

/** Crear un envío: qué va, para quién y cómo se empaca. */
export function EmpresaEnvioNuevo() {
  const navigate = useNavigate();
  const { datos, cargar } = useEmpresa();
  const productos = (datos?.productos ?? []).filter((p) => p.stock > 0);
  const [paso, setPaso] = useState(1);
  const [van, setVan] = useState<Record<number, number>>({});
  const [ciudad, setCiudad] = useState<string | null>(null);
  const [f, setF] = useState({ destinatario: '', telefono: '', nota: '' });
  const [lugar, setLugar] = useState<Lugar>({ texto: '', punto: null });
  const donde = ciudad ?? datos?.empresa.ciudad ?? 'Buenaventura';
  const [empaque, setEmpaque] = useState<string>('caja');
  const [factura, setFactura] = useState({ numero: '', cufe: '' });
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const items = Object.entries(van)
    .filter(([, n]) => n > 0)
    .map(([id, cantidad]) => ({ id, cantidad: String(cantidad) }));
  const tarifa = datos?.empresa.tarifa ?? 6000;

  const seguir = async () => {
    setError(null);
    if (paso === 1) {
      if (!items.length) return setError('Elige al menos un producto.');
      return setPaso(2);
    }
    if (paso === 2) {
      if (f.destinatario.trim().length < 2) return setError('Escribe quién recibe.');
      if (!telefonoValido(f.telefono)) return setError('Revisa el celular.');
      return setPaso(3);
    }
    if (paso === 3) {
      if (lugar.texto.trim().length < 5) return setError('Escribe la dirección completa.');
      return setPaso(4);
    }
    const cufe = factura.cufe.replace(/\s/g, '').toLowerCase();
    if (cufe && !/^[0-9a-f]{96}$/.test(cufe))
      return setError('El CUFE tiene 96 caracteres. Cópialo completo de la factura.');
    setOcupado(true);
    const { data, error: fallo } = await empresaDespachoCrear({
      ...f,
      direccion: lugar.texto.trim(),
      ciudad: donde,
      empaque,
      items,
      factura: { numero: factura.numero, cufe },
    });
    setOcupado(false);
    if (fallo || !data?.ok)
      return setError(data?.error ?? 'No se guardó. Revisa tu internet e intenta de nuevo.');
    sonar('listo');
    void cargar();
    void navigate('/empresa/envios', { replace: true });
  };
  const campo = (k: keyof typeof f, t: string, modo?: 'tel') => (
    <label className={s.campo}>
      {t}
      <span>
        <input
          value={f[k]}
          {...(modo ? { inputMode: modo } : {})}
          onChange={(x) => setF({ ...f, [k]: x.target.value })}
        />
      </span>
    </label>
  );
  return (
    <Pasos
      paso={paso}
      total={4}
      titulo={
        ['¿Qué enviamos?', '¿Para quién es?', '¿A dónde va?', '¿Cómo lo empacamos?'][paso - 1]!
      }
      fotos={FOTOS}
      onVolver={() => (paso === 1 ? navigate('/empresa/envios') : setPaso(paso - 1))}
      error={error}
      accion={{
        texto: ocupado ? 'Creando…' : paso < 4 ? 'Continuar' : `Enviar por ${copFormatter(tarifa)}`,
        onClick: () => void seguir(),
        disabled: ocupado,
        I: paso < 4 ? ArrowRight : Check,
      }}
    >
      {paso === 1 ? (
        productos.length ? (
          <div className={s.lista}>
            {productos.map((p) => (
              <div key={p.id} className={s.item}>
                <div>
                  <b>{p.nombre}</b>
                  <small>{p.stock} en bodega</small>
                </div>
                <Cantidad
                  n={van[p.id] ?? 0}
                  max={p.stock}
                  etiqueta={p.nombre}
                  onCambiar={(n) => setVan({ ...van, [p.id]: n })}
                />
              </div>
            ))}
          </div>
        ) : (
          <>
            <p className={s.suave}>Todavía no tienes unidades en la bodega.</p>
            <button type="button" className={s.boton} onClick={() => navigate('/empresa/cajas')}>
              Llevar a bodega
            </button>
          </>
        )
      ) : paso === 2 ? (
        <>
          {campo('destinatario', 'Quién recibe')}
          {campo('telefono', 'Celular', 'tel')}
        </>
      ) : paso === 3 ? (
        <>
          <Elegir
            etiqueta="Ciudad"
            valor={donde}
            opciones={[
              ['Buenaventura', 'Buenaventura'],
              ['Cali', 'Cali'],
            ]}
            onElegir={(c) => {
              setCiudad(c);
              setLugar({ texto: lugar.texto, punto: null });
            }}
          />
          <DireccionMapa
            key={donde}
            etiqueta="Dirección"
            lugar={lugar}
            onCambiar={setLugar}
            fuente={fuenteMapa(donde === 'Cali' ? 'cali' : 'buenaventura')}
            alto={230}
          />
        </>
      ) : (
        <>
          <Elegir
            etiqueta="Empaque"
            valor={empaque}
            opciones={EMPAQUES.map((x) => [x.id, x.n, x.d])}
            onElegir={setEmpaque}
          />
          {campo('nota', 'Indicaciones (opcional)')}
          <details className={e.factura}>
            <summary>
              <FileText size={18} aria-hidden="true" /> Adjuntar factura electrónica
            </summary>
            <label className={s.campo}>
              Número
              <span>
                <input
                  value={factura.numero}
                  placeholder="FE-1024"
                  onChange={(x) => setFactura({ ...factura, numero: x.target.value })}
                />
              </span>
            </label>
            <label className={s.campo}>
              CUFE
              <span>
                <input
                  value={factura.cufe}
                  onChange={(x) => setFactura({ ...factura, cufe: x.target.value })}
                />
              </span>
            </label>
          </details>
        </>
      )}
    </Pasos>
  );
}
