import { empresaIngresoCrear } from '@domix/api/empresa';
import { CAJAS, empacar, revisarCaja, type CajaArmada } from '@domix/core';
import { fuenteMapa } from '@domix/api/fuente-mapa';
import { sonar } from '@domix/ui';
import { DireccionMapa, type Lugar } from '@domix/ui/direccion-mapa';
import type { Toma } from '../lib/Escena';
import { ArrowRight, Check, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import s from '../lib/app.module.css';
import { Caja3D } from '../lib/Caja3D';
import { fechaEn, diaCorto, useEmpresa } from '../lib/empresa';
import { Cantidad, Pasos } from '../lib/Pasos';
import { useProductoModal } from '../lib/productoModal';
import e from './Empresa.module.css';

const FOTOS: readonly Toma[] = [
  ['bodega', '50% 12%'],
  ['empaque', '50% 18%'],
  ['van', '50% 56%'],
];

/** Enviar inventario a la bodega: qué va, en qué cajas, cómo llega y sus etiquetas. */
export function EmpresaCajas() {
  const navigate = useNavigate();
  const { datos, cargar } = useEmpresa();
  const nuevoProducto = useProductoModal(cargar);
  const productos = datos?.productos ?? [];
  const [paso, setPaso] = useState(1);
  const [van, setVan] = useState<Record<number, number>>({});
  const [cajas, setCajas] = useState<CajaArmada[]>([]);
  const [bodega, setBodega] = useState<string | null>(null);
  const [modo, setModo] = useState<'llevo' | 'recogen'>('llevo');
  const [elegido, setLugar] = useState<Lugar | null>(null);
  const [fecha, setFecha] = useState(fechaEn(1));
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  const lista = Object.entries(van)
    .map(([id, cantidad]) => ({ id: Number(id), cantidad }))
    .filter((x) => x.cantidad > 0);
  const nombre = (id: number) => productos.find((p) => p.id === id)?.nombre ?? '';
  const enCajas = (id: number) =>
    cajas.reduce((t, c) => t + (c.items.find((i) => i.id === id)?.cantidad ?? 0), 0);
  const faltan = lista
    .map((x) => ({ ...x, cantidad: x.cantidad - enCajas(x.id) }))
    .filter((x) => x.cantidad !== 0);
  const ciudad = bodega ?? datos?.empresa.ciudad ?? 'Buenaventura';
  const lugar = elegido ?? { texto: datos?.empresa.direccion ?? '', punto: null };
  const donde = lugar.texto;

  const cambiarCaja = (id: string, f: (c: CajaArmada) => CajaArmada) =>
    setCajas((v) => v.map((c) => (c.id === id ? f(c) : c)));
  const ponerEn = (caja: string, id: number, cantidad: number) =>
    cambiarCaja(caja, (c) => ({
      ...c,
      items: [...c.items.filter((i) => i.id !== id), { id, cantidad }].sort((a, b) => a.id - b.id),
    }));

  const seguir = async () => {
    setError(null);
    if (paso === 1) {
      if (!lista.length) return setError('Escribe cuántas unidades vas a enviar.');
      setCajas(empacar(lista, productos));
      sonar('toque');
      return setPaso(2);
    }
    if (paso === 2) {
      const mala = cajas.findIndex((c) => revisarCaja(c, productos).problema);
      if (mala >= 0)
        return setError(`Caja ${mala + 1}: ${revisarCaja(cajas[mala]!, productos).problema}`);
      if (faltan.length)
        return setError(
          faltan[0]!.cantidad > 0
            ? `Faltan ${faltan[0]!.cantidad} de ${nombre(faltan[0]!.id)} por meter en una caja.`
            : `Hay ${-faltan[0]!.cantidad} de más de ${nombre(faltan[0]!.id)}.`,
        );
      return setPaso(3);
    }
    if (modo === 'recogen' && donde.trim().length < 5) return setError('Escribe dónde recogemos.');
    setOcupado(true);
    const { data, error: fallo } = await empresaIngresoCrear({
      bodega: ciudad,
      modo,
      direccion: modo === 'recogen' ? donde : '',
      fecha,
      cajas: cajas
        .map((c) => ({
          largo: c.largo,
          ancho: c.ancho,
          alto: c.alto,
          peso: revisarCaja(c, productos).peso,
          items: c.items.filter((i) => i.cantidad > 0),
        }))
        .filter((c) => c.items.length),
    });
    setOcupado(false);
    if (fallo || !data?.ok || !data.codigo)
      return setError(data?.error ?? 'No se guardó. Revisa tu internet e intenta de nuevo.');
    sonar('listo');
    void cargar();
    void navigate(`/empresa/cajas/${data.codigo}`, { replace: true });
  };

  const TITULO = ['¿Qué envías a la bodega?', 'Así van tus cajas', '¿Cómo llegan?'];
  const unidades = lista.reduce((t, x) => t + x.cantidad, 0);
  return (
    <Pasos
      paso={paso}
      total={3}
      titulo={TITULO[paso - 1]!}
      fotos={FOTOS}
      {...(paso === 2
        ? { ayuda: `Las armamos por ti con ${unidades} unidades. Cámbialas si quieres.` }
        : {})}
      onVolver={() => (paso === 1 ? navigate('/empresa') : setPaso(paso - 1))}
      error={error}
      accion={{
        texto: ocupado
          ? 'Guardando…'
          : paso === 1
            ? 'Armar cajas'
            : paso === 2
              ? 'Continuar'
              : 'Crear etiquetas',
        onClick: () => void seguir(),
        disabled: ocupado,
        I: paso === 3 ? Check : ArrowRight,
      }}
    >
      {paso === 1 ? (
        <>
          <div className={s.lista}>
            {productos.map((p) => (
              <div key={p.id} className={s.item}>
                <div>
                  <b>{p.nombre}</b>
                  <small>{p.stock} en bodega</small>
                </div>
                <Cantidad
                  n={van[p.id] ?? 0}
                  etiqueta={p.nombre}
                  onCambiar={(n) => setVan({ ...van, [p.id]: n })}
                />
              </div>
            ))}
          </div>
          <button type="button" className={s.boton2} onClick={() => nuevoProducto()}>
            <Plus size={19} aria-hidden="true" /> Nuevo producto
          </button>
        </>
      ) : paso === 2 ? (
        <>
          <div className={e.cajas}>
            {cajas.map((c, i) => {
              const r = revisarCaja(c, productos);
              return (
                <article key={c.id} data-mal={r.problema ? '' : undefined}>
                  <div className={e.figura}>
                    <Caja3D largo={c.largo} ancho={c.ancho} alto={c.alto} lleno={r.lleno} />
                  </div>
                  <div className={e.contenido}>
                    <div className={s.fila}>
                      <b>Caja {i + 1}</b>
                      <small>
                        {r.peso} kg, {Math.min(r.lleno, 999)}% llena
                      </small>
                    </div>
                    <div
                      className={e.tamanos}
                      role="group"
                      aria-label={`Tamaño de la caja ${i + 1}`}
                    >
                      {CAJAS.map((k) => (
                        <button
                          key={k.id}
                          type="button"
                          aria-pressed={
                            c.largo === k.largo && c.ancho === k.ancho && c.alto === k.alto
                          }
                          onClick={() =>
                            cambiarCaja(c.id, (x) => ({
                              ...x,
                              largo: k.largo,
                              ancho: k.ancho,
                              alto: k.alto,
                            }))
                          }
                        >
                          {k.nombre}
                        </button>
                      ))}
                    </div>
                    {lista.map((x) => {
                      const n = c.items.find((y) => y.id === x.id)?.cantidad ?? 0;
                      return (
                        <div key={x.id} className={e.linea}>
                          <span>{nombre(x.id)}</span>
                          <Cantidad
                            n={n}
                            etiqueta={nombre(x.id)}
                            onCambiar={(v) => ponerEn(c.id, x.id, v)}
                          />
                        </div>
                      );
                    })}
                    {r.problema ? <p className={s.error}>{r.problema}</p> : null}
                    {cajas.length > 1 && r.unidades === 0 ? (
                      <button
                        type="button"
                        className={s.enlace}
                        onClick={() => setCajas(cajas.filter((x) => x.id !== c.id))}
                      >
                        <Trash2 size={16} aria-hidden="true" /> Quitar caja
                      </button>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
          <button
            type="button"
            className={s.boton2}
            onClick={() =>
              setCajas([
                ...cajas,
                {
                  id: `extra-${Date.now()}`,
                  largo: CAJAS[1].largo,
                  ancho: CAJAS[1].ancho,
                  alto: CAJAS[1].alto,
                  items: [],
                },
              ])
            }
          >
            <Plus size={19} aria-hidden="true" /> Otra caja
          </button>
        </>
      ) : (
        <>
          <Elegir
            etiqueta="Bodega"
            valor={ciudad}
            opciones={[
              ['Buenaventura', 'Buenaventura'],
              ['Cali', 'Cali'],
            ]}
            onElegir={setBodega}
          />
          <Elegir
            etiqueta="Cómo llegan"
            valor={modo}
            opciones={[
              ['llevo', 'Las llevo yo'],
              ['recogen', 'Recójanlas'],
            ]}
            onElegir={(m) => setModo(m as 'llevo' | 'recogen')}
          />
          {modo === 'recogen' ? (
            <DireccionMapa
              etiqueta="¿Dónde recogemos?"
              lugar={lugar}
              onCambiar={setLugar}
              fuente={fuenteMapa(ciudad === 'Cali' ? 'cali' : 'buenaventura')}
            />
          ) : null}
          <Elegir
            etiqueta="Qué día"
            valor={fecha}
            opciones={[0, 1, 2, 3, 4].map((n) => [
              fechaEn(n),
              n === 0 ? 'Hoy' : n === 1 ? 'Mañana' : diaCorto(fechaEn(n)),
            ])}
            onElegir={setFecha}
          />
        </>
      )}
    </Pasos>
  );
}

export function Elegir({
  etiqueta,
  valor,
  opciones,
  onElegir,
}: {
  etiqueta: string;
  valor: string;
  opciones: ReadonlyArray<readonly [string, string, string?]>;
  onElegir: (v: string) => void;
}) {
  return (
    <div className={e.elegir} role="group" aria-label={etiqueta}>
      <span>{etiqueta}</span>
      <div>
        {opciones.map(([id, n, d]) => (
          <button
            key={id}
            type="button"
            aria-pressed={valor === id}
            onClick={() => {
              sonar('toque');
              onElegir(id);
            }}
          >
            <b>{n}</b>
            {d ? <small>{d}</small> : null}
          </button>
        ))}
      </div>
    </div>
  );
}
