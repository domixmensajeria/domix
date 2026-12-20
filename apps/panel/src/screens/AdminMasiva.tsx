import { copFormatter } from '@domix/core';
import { useDomixFeedback } from '@domix/ui';
import { Link as RouterLink } from 'react-router';
import { Banknote, BusFront, LayoutDashboard, Plus } from 'lucide-react';
import { domix_logo_blanco, img_f56f6ab7 } from '@domix/assets';
import { panelActions, usePanelStore } from '../lib/panelStore';
import { NavBadge, SesionIniciales, SesionNombre, SesionRol } from '../lib/PanelShell';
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
          <aside className={styles.s3}>
            <div className={styles.s4}>
              <img src={domix_logo_blanco} alt="Domix" className={styles.s5} />
            </div>
            <div className={styles.s6}>
              <div className={styles.s7}>Operación</div>
              <RouterLink to="/" className={styles.s8}>
                <LayoutDashboard
                  size={18}
                  strokeWidth={1.7}
                  aria-hidden="true"
                  style={{ flexShrink: '0' }}
                />
                <span className={styles.s9}>Inicio</span>
              </RouterLink>
              <RouterLink to="/pedidos" className={styles.s8}>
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
                  <path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"></path>
                  <path d="M12 22V12"></path>
                  <path d="m3.3 7 7.703 4.734a2 2 0 0 0 1.994 0L20.7 7"></path>
                  <path d="m7.5 4.27 9 5.15"></path>
                </svg>
                <span className={styles.s9}>Pedidos en vivo</span>
                <NavBadge tipo="pedidos" className={styles.s11} />
              </RouterLink>
              <RouterLink to="/cali" className={styles.s8}>
                <BusFront
                  size={18}
                  strokeWidth={1.7}
                  aria-hidden="true"
                  style={{ flexShrink: '0' }}
                />
                <span className={styles.s9}>Viajes a Cali</span>
              </RouterLink>
              <RouterLink to="/masiva" aria-current="page" className={styles.s12}>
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
                  <path d="M2.97 12.92A2 2 0 0 0 2 14.63v3.24a2 2 0 0 0 .97 1.71l3 1.8a2 2 0 0 0 2.06 0L12 19v-5.5l-5-3-4.03 2.42Z"></path>
                  <path d="m7 16.5-4.74-2.85"></path>
                  <path d="m7 16.5 5-3"></path>
                  <path d="M7 16.5v5.17"></path>
                  <path d="M12 13.5V19l3.97 2.38a2 2 0 0 0 2.06 0l3-1.8a2 2 0 0 0 .97-1.71v-3.24a2 2 0 0 0-.97-1.71L17 10.5l-5 3Z"></path>
                  <path d="m17 16.5-5-3"></path>
                  <path d="m17 16.5 4.74-2.85"></path>
                  <path d="M17 16.5v5.17"></path>
                  <path d="M7.97 4.42A2 2 0 0 0 7 6.13v4.37l5 3 5-3V6.13a2 2 0 0 0-.97-1.71l-3-1.8a2 2 0 0 0-2.06 0l-3 1.8Z"></path>
                  <path d="M12 8 7.26 5.15"></path>
                  <path d="m12 8 4.74-2.85"></path>
                  <path d="M12 13.5V8"></path>
                </svg>
                <span className={styles.s9}>Entrega masiva</span>
              </RouterLink>
              <RouterLink to="/bandeja" className={styles.s8}>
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
                  <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"></path>
                </svg>
                <span className={styles.s9}>Bandeja WhatsApp</span>
                <NavBadge tipo="bandeja" className={styles.s11} />
              </RouterLink>
              <RouterLink to="/solicitudes" className={styles.s8}>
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
                  <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"></path>
                  <path d="M14 2v4a2 2 0 0 0 2 2h4"></path>
                  <path d="m9 15 2 2 4-4"></path>
                </svg>
                <span className={styles.s9}>Solicitudes</span>
                <NavBadge tipo="solicitudes" className={styles.s11} />
              </RouterLink>
            </div>
            <div className={styles.s6}>
              <div className={styles.s7}>Dinero</div>
              <RouterLink to="/pagos" className={styles.s8}>
                <Banknote
                  size={18}
                  strokeWidth={1.7}
                  aria-hidden="true"
                  style={{ flexShrink: '0' }}
                />
                <span className={styles.s9}>Pagos y 48 h</span>
              </RouterLink>
              <RouterLink to="/despacho" className={styles.s8}>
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
                  <line x1="21" x2="14" y1="4" y2="4"></line>
                  <line x1="10" x2="3" y1="4" y2="4"></line>
                  <line x1="21" x2="12" y1="12" y2="12"></line>
                  <line x1="8" x2="3" y1="12" y2="12"></line>
                  <line x1="21" x2="16" y1="20" y2="20"></line>
                  <line x1="12" x2="3" y1="20" y2="20"></line>
                  <line x1="14" x2="14" y1="2" y2="6"></line>
                  <line x1="8" x2="8" y1="10" y2="14"></line>
                  <line x1="16" x2="16" y1="18" y2="22"></line>
                </svg>
                <span className={styles.s9}>Tarifas y Turbo</span>
              </RouterLink>
            </div>
            <div className={styles.s6}>
              <div className={styles.s7}>Sistema</div>
              <RouterLink to="/avisos" className={styles.s8}>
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
                  <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"></path>
                  <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"></path>
                  <path d="M4 2C2.8 3.7 2 5.7 2 8"></path>
                  <path d="M22 8c0-2.3-.8-4.3-2-6"></path>
                </svg>
                <span className={styles.s9}>Avisos y PIN</span>
              </RouterLink>
              <RouterLink to="/equipo" className={styles.s8}>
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
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path>
                  <circle cx="9" cy="7" r="4"></circle>
                  <path d="M22 21v-2a4 4 0 0 0-3-3.87"></path>
                  <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
                </svg>
                <span className={styles.s9}>Equipo y roles</span>
              </RouterLink>
            </div>
            <div className={styles.s13}>
              <span className={styles.s14}>
                <SesionIniciales />
              </span>
              <div className={styles.s15}>
                <div className={styles.s16}>
                  <SesionNombre />
                </div>
                <div className={styles.s17}>
                  <SesionRol />
                </div>
              </div>
            </div>
          </aside>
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
