import { copFormatter } from '@domix/core';
import { ChevronRight, PackagePlus, Truck, Warehouse } from 'lucide-react';
import { Link } from 'react-router';
import s from '../lib/app.module.css';
import { Avisos } from '../lib/Avisos';
import { diaCorto, PASOS_ENVIO, useEmpresa } from '../lib/empresa';
import { Escena } from '../lib/Escena';
import { Marco, Portada } from '../lib/Marco';
import e from './Empresa.module.css';

/** Inicio de la empresa: qué hay en bodega, qué está saliendo y qué sigue. */
export function Empresa() {
  const { datos, error } = useEmpresa();
  const productos = datos?.productos ?? [];
  const despachos = datos?.despachos ?? [];
  const unidades = productos.reduce((t, p) => t + p.stock, 0);
  const pocos = productos.filter((p) => p.stock <= p.minimo && p.stock > 0);
  const mes = new Date().toISOString().slice(0, 7);
  const delMes = despachos.filter((d) => d.creado_at.startsWith(mes) && d.estado !== 'cancelado');
  const cobro = delMes.reduce((t, d) => t + Number(d.tarifa), 0) + unidades * 1000;
  const llegan = (datos?.ingresos ?? []).filter((i) => i.estado === 'por_llegar');
  const PRIMEROS: Array<[string, string, string, boolean]> = [
    ['Crea tus productos', 'Nombre, medidas y peso', '/empresa/inventario', productos.length > 0],
    [
      'Empaca y envía a la bodega',
      'Te decimos qué cajas usar',
      '/empresa/cajas',
      !!datos?.ingresos.length,
    ],
    [
      'Despacha tu primera venta',
      'Nosotros la entregamos',
      '/empresa/envios/nuevo',
      despachos.length > 0,
    ],
  ];
  const nuevo = PRIMEROS.some(([, , , hecho]) => !hecho);
  return (
    <Marco>
      <div role="main" className={s.hoja}>
        <div className={s.dos}>
          <div className={s.col}>
            <Portada
              foto="bodega"
              foco="50% 12%"
              titulo={datos?.empresa.nombre ?? 'Tu empresa'}
              texto={`${unidades.toLocaleString('es-CO')} unidades en bodega`}
            />
            <div className={`${s.caja} ${s.datos}`}>
              <div>
                <b>{productos.length}</b>
                <span>productos</span>
              </div>
              <div>
                <b>{delMes.length}</b>
                <span>envíos este mes</span>
              </div>
              <div>
                <b>{copFormatter(cobro)}</b>
                <span>estimado del mes</span>
              </div>
            </div>
          </div>
          <div className={s.col}>
            {error && !datos ? (
              <p className={s.error}>No pudimos cargar tus datos. Revisa tu internet.</p>
            ) : null}
            <Avisos />
            {datos && nuevo ? (
              <ol className={e.primeros}>
                {PRIMEROS.map(([t, x, a, hecho], i) => (
                  <li key={t} data-hecho={hecho || undefined}>
                    <Link to={a}>
                      <i aria-hidden="true">{hecho ? '✓' : i + 1}</i>
                      <span>
                        <b>{t}</b>
                        <small>{x}</small>
                      </span>
                      <ChevronRight size={18} aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ol>
            ) : null}
            <Link to="/empresa/envios" className={`${s.caja} ${e.tubo}`}>
              {PASOS_ENVIO.map((p) => (
                <span key={p.id}>
                  <b>{despachos.filter((d) => d.estado === p.id).length}</b>
                  {p.n}
                </span>
              ))}
            </Link>
            {llegan.length || pocos.length ? (
              <div className={s.lista}>
                {llegan.slice(0, 3).map((i) => (
                  <Link key={i.codigo} to={`/empresa/cajas/${i.codigo}`} className={s.item}>
                    <i>
                      <PackagePlus size={20} aria-hidden="true" />
                    </i>
                    <div>
                      <b>
                        {i.cajas.length} {i.cajas.length === 1 ? 'caja' : 'cajas'} a {i.bodega}
                      </b>
                      <small>
                        {i.codigo}, {diaCorto(i.fecha)}
                      </small>
                    </div>
                    <ChevronRight size={18} aria-hidden="true" />
                  </Link>
                ))}
                {pocos.slice(0, 3).map((p) => (
                  <Link key={p.id} to="/empresa/cajas" className={s.item}>
                    <i>
                      <Warehouse size={20} aria-hidden="true" />
                    </i>
                    <div>
                      <b>
                        Quedan {p.stock} de {p.nombre}
                      </b>
                      <small>Envía más a la bodega</small>
                    </div>
                    <ChevronRight size={18} aria-hidden="true" />
                  </Link>
                ))}
              </div>
            ) : null}
            <div className={s.grupo}>
              <Link to="/empresa/envios/nuevo" className={s.boton}>
                <Truck size={19} aria-hidden="true" /> Crear envío
              </Link>
              <Link to="/empresa/cajas" className={s.boton2}>
                <PackagePlus size={19} aria-hidden="true" /> Llevar a bodega
              </Link>
            </div>
            <Escena de="paquetes" />
          </div>
        </div>
      </div>
    </Marco>
  );
}
