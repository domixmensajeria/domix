import { empresaProductoArchivar } from '@domix/api/empresa';
import { useDomixFeedback } from '@domix/ui';
import { PackagePlus, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import s from '../lib/app.module.css';
import { Caja3D } from '../lib/Caja3D';
import { useEmpresa } from '../lib/empresa';
import { Escena } from '../lib/Escena';
import { Marco } from '../lib/Marco';
import { useProductoModal } from '../lib/productoModal';
import e from './Empresa.module.css';

/** Productos con sus medidas y lo que hay en bodega. */
export function EmpresaInventario() {
  const { datos, cargar } = useEmpresa();
  const { toast } = useDomixFeedback();
  const navigate = useNavigate();
  const editar = useProductoModal(cargar);
  const [q, setQ] = useState('');
  const productos = datos?.productos ?? [];
  const f = q.trim().toLowerCase();
  const ver = productos.filter(
    (p) => !f || p.nombre.toLowerCase().includes(f) || p.sku.toLowerCase().includes(f),
  );
  const borrar = async (id: number) => {
    const { data } = await empresaProductoArchivar(id);
    if (!data?.ok) return toast(data?.error ?? 'No se pudo borrar.', 'warn');
    await cargar();
    toast('Producto borrado.', 'info');
  };
  return (
    <Marco
      accion={
        productos.length
          ? { texto: 'Llevar a bodega', onClick: () => navigate('/empresa/cajas'), I: PackagePlus }
          : { texto: 'Nuevo producto', onClick: () => editar(), I: Plus }
      }
    >
      <div role="main" className={s.hoja}>
        <div className={s.fila}>
          <h1 className={s.titulo}>Inventario</h1>
          <button type="button" className={`${s.boton2} ${e.corto}`} onClick={() => editar()}>
            <Plus size={19} aria-hidden="true" /> Producto
          </button>
        </div>
        {productos.length > 6 ? (
          <label className={e.buscar}>
            <Search size={19} aria-hidden="true" />
            <input
              value={q}
              onChange={(x) => setQ(x.target.value)}
              placeholder="Nombre o referencia"
              aria-label="Buscar producto"
            />
          </label>
        ) : null}
        {datos && !productos.length ? (
          <p className={s.suave}>Agrega tu primer producto con sus medidas y peso.</p>
        ) : null}
        <div className={e.productos}>
          {ver.map((p) => (
            <article key={p.id} data-poco={(p.stock > 0 && p.stock <= p.minimo) || undefined}>
              <div className={e.figura}>
                <Caja3D largo={p.largo} ancho={p.ancho} alto={p.alto} />
              </div>
              <div>
                <b>{p.nombre}</b>
                <small>{p.sku}</small>
                <strong>
                  {p.stock.toLocaleString('es-CO')} <span>en bodega</span>
                </strong>
                <small>
                  {p.largo} × {p.ancho} × {p.alto} cm, {p.peso} kg
                </small>
              </div>
              <span className={e.botones}>
                <button type="button" aria-label={`Editar ${p.nombre}`} onClick={() => editar(p)}>
                  <Pencil size={17} aria-hidden="true" />
                </button>
                {p.stock === 0 ? (
                  <button
                    type="button"
                    aria-label={`Borrar ${p.nombre}`}
                    onClick={() => void borrar(p.id)}
                  >
                    <Trash2 size={17} aria-hidden="true" />
                  </button>
                ) : null}
              </span>
            </article>
          ))}
        </div>
        <Escena de="paquetes" />
      </div>
    </Marco>
  );
}
