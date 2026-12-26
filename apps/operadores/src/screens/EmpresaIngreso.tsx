import { domix_logo_blanco } from '@domix/assets';
import { empresaIngresoCancelar } from '@domix/api/empresa';
import { useDomixFeedback } from '@domix/ui';
import { barras, trazos } from '@domix/ui/codigos';
import { Printer } from 'lucide-react';
import { useNavigate, useParams } from 'react-router';
import s from '../lib/app.module.css';
import { diaCorto, useEmpresa } from '../lib/empresa';
import { Marco, Volver } from '../lib/Marco';
import e from './Empresa.module.css';

const ESTADO = { por_llegar: 'Por llegar', recibido: 'Recibido', cancelado: 'Cancelado' };

function Dibujo({ de, tipo }: { de: string; tipo: 'qr' | 'barras' }) {
  const { d, n } = tipo === 'qr' ? trazos(de) : barras(de);
  return (
    <svg
      viewBox={`0 0 ${n} ${tipo === 'qr' ? n : 10}`}
      preserveAspectRatio={tipo === 'qr' ? undefined : 'none'}
      shapeRendering="crispEdges"
      role="img"
      aria-label={`Código ${de}`}
    >
      <path d={d} fill="#000" />
    </svg>
  );
}

/** Un ingreso a la bodega: una etiqueta por caja, lista para imprimir y pegar. */
export function EmpresaIngreso() {
  const { codigo } = useParams();
  const { datos, cargar } = useEmpresa();
  const { openModal, toast } = useDomixFeedback();
  const navigate = useNavigate();
  const i = datos?.ingresos.find((x) => x.codigo === codigo);
  if (!i)
    return (
      <Marco>
        <div role="main" className={s.hoja}>
          <Volver a="/empresa" />
          <p className={s.suave}>{datos ? 'No encontramos ese ingreso.' : 'Cargando…'}</p>
        </div>
      </Marco>
    );
  const cancelar = () =>
    openModal({
      title: '¿Cancelar este ingreso?',
      subtitle: 'Las etiquetas dejan de servir.',
      danger: true,
      confirmLabel: 'Sí, cancelar',
      onConfirm: async () => {
        const { data } = await empresaIngresoCancelar(i.codigo);
        if (!data?.ok) throw new Error(data?.error ?? 'No se pudo cancelar.');
        await cargar();
        toast('Ingreso cancelado.', 'info');
        navigate('/empresa');
      },
    });
  return (
    <Marco accion={{ texto: 'Imprimir etiquetas', onClick: () => window.print(), I: Printer }}>
      <div role="main" className={`${s.hoja} ${e.ingreso}`}>
        <div className={s.fila}>
          <Volver a="/empresa" />
          <span className={s.dato} data-gris={i.estado === 'recibido' ? undefined : true}>
            {ESTADO[i.estado]}
          </span>
        </div>
        <h1 className={s.titulo}>
          {i.estado === 'por_llegar' ? 'Pega una etiqueta en cada caja' : i.codigo}
        </h1>
        <p className={s.suave}>
          {i.modo === 'llevo' ? 'Llévalas a la bodega de' : 'Las recogemos para la bodega de'}{' '}
          {i.bodega} {diaCorto(i.fecha)}.
        </p>
        <div className={e.etiquetas}>
          {i.cajas.map((c) => {
            const id = `${i.codigo}-${c.n}`;
            return (
              <article key={c.n} translate="no">
                <header>
                  <img src={domix_logo_blanco} alt="Domix" />
                  <strong>{i.bodega === 'Cali' ? 'CLO' : 'BUN'}</strong>
                </header>
                <div className={e.centro}>
                  <Dibujo de={id} tipo="qr" />
                  <dl>
                    <div>
                      <dt>Empresa</dt>
                      <dd>{datos!.empresa.nombre}</dd>
                    </div>
                    <div>
                      <dt>Caja</dt>
                      <dd>
                        {c.n} de {i.cajas.length}
                      </dd>
                    </div>
                    <div>
                      <dt>Medidas</dt>
                      <dd>
                        {c.largo} × {c.ancho} × {c.alto} cm, {c.peso} kg
                      </dd>
                    </div>
                  </dl>
                </div>
                <ul>
                  {c.items.map((x) => (
                    <li key={x.id}>
                      <span>{x.nombre}</span> <b>{x.cantidad}</b>
                    </li>
                  ))}
                </ul>
                <div className={e.barras}>
                  <Dibujo de={id} tipo="barras" />
                  <span>{id}</span>
                </div>
              </article>
            );
          })}
        </div>
        {i.estado === 'por_llegar' ? (
          <button type="button" className={s.enlace} onClick={cancelar}>
            Cancelar ingreso
          </button>
        ) : null}
      </div>
    </Marco>
  );
}
