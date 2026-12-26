import { copFormatter } from '@domix/core';
import { useDomixFeedback } from '@domix/ui';

import { Plus } from 'lucide-react';
import { img_f56f6ab7 } from '@domix/assets';
import { panelActions, usePanelStore } from '../lib/panelStore';

import styles from './AdminMasiva.module.css';

export function AdminMasiva() {
  const store = usePanelStore();
  const { openModal, toast } = useDomixFeedback();

  const totalPackages = store.masivaBatches.reduce((a, b) => a + b.entregas, 0);
  const totalRevenue = store.masivaBatches.reduce((a, b) => a + b.entregas * b.tarifaUnidad, 0);

  const openAlliesModal = () => {
    const allies = Array.from(new Set(store.masivaBatches.map((b) => b.empresa)));
    openModal({
      badge: 'Empresas con convenio B2B',
      title: 'Comercios aliados activos',
      subtitle: 'Comercios con recogida programada y tarifa preferencial por volumen.',
      summaryRows: allies.map((empresa) => {
        const count = store.masivaBatches
          .filter((b) => b.empresa === empresa)
          .reduce((acc, b) => acc + b.entregas, 0);
        return { label: empresa, value: `${count} envíos activos` };
      }),
      confirmLabel: 'Entendido',
    });
  };

  const openNewBatchModal = () => {
    openModal({
      badge: 'Despacho masivo',
      title: 'Nuevo lote de entregas',
      subtitle: 'La tarifa por unidad se ajusta automáticamente según volumen.',
      fields: [
        { name: 'nombre_comercio', label: 'Comercio o empresa', required: true },
        { name: 'contacto_nombre', label: 'Persona de contacto' },
        { name: 'telefono', label: 'Celular del comercio', required: true },
        { name: 'direccion_recogida', label: 'Dirección de recogida', required: true },
        { name: 'descripcion_carga', label: 'Qué se entrega', required: true },
        {
          name: 'cantidad_unidades',
          label: 'Cantidad de paquetes',
          type: 'number',
          defaultValue: '12',
          required: true,
        },
        {
          name: 'franja_horaria',
          label: 'Franja',
          type: 'select',
          defaultValue: 'manana',
          options: [
            { value: 'manana', label: 'Mañana' },
            { value: 'tarde', label: 'Tarde' },
            { value: 'todo_el_dia', label: 'Todo el día' },
          ],
        },
      ],
      confirmLabel: 'Programar lote',
      onConfirm: async (v) => {
        const item = await panelActions.createMasivaBatch(v);
        toast(`Lote ${item.codigo} programado por ${copFormatter(item.total)}.`, 'success');
      },
    });
  };
  return (
    <>
      <div className={styles.s1}>
        <div className={styles.s2}>
          <main className={styles.s18}>
            <header className={styles.s19}>
              <h1 className={styles.s20}>Distribución Masiva y Bodegaje B2B</h1>
              <button type="button" onClick={openAlliesModal} className={styles.s21}>
                <svg
                  aria-hidden="true"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={styles.s10}
                >
                  <path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"></path>
                  <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"></path>
                  <path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4"></path>
                  <path d="M2 7h20"></path>
                  <path d="M22 7v3a2 2 0 0 1-2 2a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 16 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 12 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 8 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 4 12a2 2 0 0 1-2-2V7"></path>
                </svg>
                <span>Empresas aliadas</span>
              </button>
              <button type="button" onClick={openNewBatchModal} className={styles.s22}>
                <Plus size={18} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
                <span>Nuevo lote</span>
              </button>
            </header>
            <section className={styles.s23}>
              <img src={img_f56f6ab7} alt="" className={styles.s24} />
              <div className={styles.s25}>
                <div className={styles.s26}>Paquetes hoy</div>
                <div className={styles.s27}>{totalPackages}</div>
              </div>
              <div className={styles.s25}>
                <div className={styles.s26}>Lotes</div>
                <div className={styles.s27}>{store.masivaBatches.length}</div>
              </div>
              <div className={styles.s25}>
                <div className={styles.s26}>Ingreso</div>
                <div className={styles.s27}>{copFormatter(totalRevenue)}</div>
              </div>
            </section>
            <section>
              <div className={styles.s28}>
                <table className={['t', styles.s29].join(' ')}>
                  <thead>
                    <tr>
                      <th scope="col" className={styles.s30}>
                        Lote
                      </th>
                      <th scope="col" className={styles.s31}>
                        Comercio
                      </th>
                      <th scope="col" className={styles.s32}>
                        Recogida
                      </th>
                      <th scope="col" className={styles.s33}>
                        Envíos
                      </th>
                      <th scope="col" className={styles.s34}>
                        Unidad
                      </th>
                      <th scope="col" className={styles.s35}>
                        Total
                      </th>
                      <th scope="col" className={styles.s32}>
                        Avance
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {store.masivaBatches.map((batch) => {
                      const ratio = batch.entregas > 0 ? batch.completadas / batch.entregas : 0;
                      const filledBars = Math.max(1, Math.min(4, Math.round(ratio * 4)));
                      return (
                        <tr key={batch.id}>
                          <th scope="row" className={styles.s36}>
                            {batch.id}
                          </th>
                          <td className={styles.s37}>{batch.empresa}</td>
                          <td className={styles.s37}>{batch.titulo}</td>
                          <td className={styles.s38}>{batch.entregas}</td>
                          <td className={styles.s38}>{copFormatter(batch.tarifaUnidad)}</td>
                          <td className={styles.s38}>
                            {copFormatter(batch.entregas * batch.tarifaUnidad)}
                          </td>
                          <td className={styles.s37}>
                            <div className={styles.s39}>
                              <span className={styles.s40}>{batch.estado}</span>
                              <span className={styles.s41}>
                                {[0, 1, 2, 3].map((dot) => (
                                  <span
                                    key={dot}
                                    className={dot < filledBars ? styles.s42 : styles.s43}
                                  ></span>
                                ))}
                              </span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
            <p className={styles.s44}>
              Almacenamiento y Distribución B2B: bodegaje desde $1.000/unidad con acta y registro
              fotográfico de ingreso · despacho inmediato desde 1 unidad por venta.
            </p>
            <section>
              <h2 className={styles.s45}>Tarifa por volumen</h2>
              <div className={styles.s46}>
                <div className={styles.s47}>
                  <div className={styles.s26}>1 a 4 envíos</div>
                  <div className={styles.s48}>$6.000</div>
                </div>
                <div className={styles.s47}>
                  <div className={styles.s26}>5 a 9 envíos</div>
                  <div className={styles.s48}>$5.000</div>
                </div>
                <div className={styles.s47}>
                  <div className={styles.s26}>10 a 19 envíos</div>
                  <div className={styles.s48}>$4.500</div>
                </div>
                <div className={styles.s47}>
                  <div className={styles.s26}>20 o más envíos</div>
                  <div className={styles.s48}>$4.000</div>
                </div>
              </div>
            </section>
          </main>
        </div>
      </div>
    </>
  );
}
