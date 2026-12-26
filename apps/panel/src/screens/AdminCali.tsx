import { caliConfig, caliGuardarConfig } from '@domix/api/rpcs';
import { bloquesDelDia, copFormatter, TABLERO_BASE, type TableroCali } from '@domix/core';
import { useEffect, useState } from 'react';
import { useDomixFeedback } from '@domix/ui';
import { Link as RouterLink } from 'react-router';
import { Banknote, BusFront, LayoutDashboard, Plus } from 'lucide-react';
import { img_1c130f49, domix_logo_blanco } from '@domix/assets';
import { panelActions, usePanelStore } from '../lib/panelStore';
import { NavBadge, SesionIniciales, SesionNombre, SesionRol } from '../lib/PanelShell';
import { QuierenViajar } from '../lib/QuierenViajar';
import styles from './AdminCali.module.css';

export function AdminCali() {
  const store = usePanelStore();
  const { openModal, toast } = useDomixFeedback();

  const totalPuestosVendidos = store.caliDepartures.reduce((acc, d) => {
    const n = Number.parseInt(d.ocupacion, 10);
    return acc + (Number.isFinite(n) ? n : 0);
  }, 0);
  const totalCapacidad = store.caliDepartures.reduce((acc, d) => {
    const parts = d.ocupacion.split(' de ');
    const n = Number.parseInt(parts[1] || '11', 10);
    return acc + (Number.isFinite(n) ? n : 11);
  }, 0);
  const totalPasajes = store.caliDepartures.reduce((acc, d) => acc + d.venta, 0);
  const totalConductores90 = store.caliDepartures.reduce((acc, d) => acc + d.netoConductor, 0);
  const totalEnv48 = store.caliDepartures.reduce((acc, d) => acc + d.enviar48, 0);
  const totalDomix10 = store.caliDepartures.reduce((acc, d) => acc + d.comisionDomix, 0);

  const openEncomiendaModal = () => {
    openModal({
      badge: 'Carga interurbana Cali',
      title: 'Registrar encomienda',
      subtitle: 'El flete se calcula con las medidas, el peso y el valor declarado.',
      fields: [
        {
          name: 'tipo_ruta',
          label: 'Sentido',
          type: 'select',
          defaultValue: 'enviar_a_cali',
          options: [
            { value: 'enviar_a_cali', label: 'Buenaventura → Cali' },
            { value: 'traer_de_cali', label: 'Cali → Buenaventura' },
          ],
        },
        { name: 'remitente_nombre', label: 'Quién envía', required: true },
        { name: 'remitente_telefono', label: 'Celular de quien envía', required: true },
        { name: 'direccion_recogida', label: 'Dirección de recogida', required: true },
        { name: 'destinatario_nombre', label: 'Quién recibe', required: true },
        { name: 'destinatario_telefono', label: 'Celular de quien recibe', required: true },
        { name: 'direccion_entrega', label: 'Dirección de entrega', required: true },
        { name: 'descripcion_paquete', label: 'Qué va en el paquete', required: true },
        { name: 'largo_cm', label: 'Largo (cm)', type: 'number', defaultValue: '40' },
        { name: 'alto_cm', label: 'Alto (cm)', type: 'number', defaultValue: '30' },
        { name: 'ancho_cm', label: 'Ancho (cm)', type: 'number', defaultValue: '25' },
        { name: 'peso_kg', label: 'Peso (kg)', type: 'number', defaultValue: '5' },
        {
          name: 'declarado_valor',
          label: 'Valor declarado (COP)',
          type: 'number',
          defaultValue: '0',
        },
      ],
      confirmLabel: 'Emitir guía',
      onConfirm: async (v) => {
        const created = await panelActions.createCaliParcel(v);
        toast(`Guía ${created.guia} registrada.`, 'success');
      },
    });
  };

  const [tablero, setTablero] = useState<TableroCali>(TABLERO_BASE);
  useEffect(() => {
    let vivo = true;
    void caliConfig().then(({ data }) => {
      const t = data as TableroCali | null;
      if (vivo && t?.tramos?.length) setTablero(t);
    });
    return () => {
      vivo = false;
    };
  }, []);
  const hora12 = (h: string) =>
    new Date(`2026-01-01T${h}:00`).toLocaleTimeString('es-CO', {
      hour: 'numeric',
      minute: '2-digit',
    });

  const openPreciosModal = () => {
    openModal({
      badge: 'Viajes a Cali',
      title: 'Precios y horario',
      subtitle: 'El precio sube a medida que se acerca la salida. Aplica al instante en la app.',
      fields: [
        ...tablero.tramos.map((t, i) => ({
          name: `p${i}`,
          label: ['Preventa', 'Precio normal', 'Último momento'][i] ?? 'Precio',
          type: 'number' as const,
          defaultValue: String(t.precio),
          required: true,
        })),
        {
          name: 'd0',
          label: 'La preventa termina (minutos antes)',
          type: 'number' as const,
          defaultValue: String(tablero.tramos[0]?.desde ?? 30),
        },
        {
          name: 'd1',
          label: 'El último momento empieza (minutos antes)',
          type: 'number' as const,
          defaultValue: String(tablero.tramos[1]?.desde ?? 15),
        },
        { name: 'inicio', label: 'Primera salida (HH:MM)', defaultValue: tablero.inicio },
        { name: 'fin', label: 'Última salida (HH:MM)', defaultValue: tablero.fin },
        {
          name: 'cada',
          label: 'Un carro cada (minutos)',
          type: 'number' as const,
          defaultValue: String(tablero.cada),
        },
      ],
      confirmLabel: 'Guardar',
      onConfirm: async (v) => {
        const { data, error } = await caliGuardarConfig({
          inicio: (v.inicio ?? '').trim(),
          fin: (v.fin ?? '').trim(),
          cada: Number(v.cada),
          tramos: [
            { desde: Number(v.d0), precio: Number(v.p0) },
            { desde: Number(v.d1), precio: Number(v.p1) },
            { desde: 0, precio: Number(v.p2) },
          ],
        });
        if (error || !data) throw new Error(error?.message ?? 'No se pudo guardar.');
        setTablero(data as TableroCali);
        toast('Precios y horario actualizados.', 'success');
      },
    });
  };

  const openProgramarSalidaModal = () => {
    openModal({
      badge: 'Corredor Buenaventura ↔ Cali',
      title: 'Programar salida placa blanca',
      subtitle: 'Se habilita de inmediato para venta por puesto (desde $60.000) en Domix.',
      fields: [
        {
          name: 'dia',
          label: 'Día',
          type: 'select',
          defaultValue: '1',
          options: [
            { value: '0', label: 'Hoy' },
            { value: '1', label: 'Mañana' },
            { value: '2', label: 'Pasado mañana' },
          ],
        },
        {
          name: 'hora',
          label: 'Hora de salida',
          type: 'select',
          defaultValue: tablero.inicio,
          options: bloquesDelDia(tablero, '2026-01-01').map((ms) => {
            const h = new Date(ms - 5 * 3600000).toISOString().slice(11, 16);
            return { value: h, label: hora12(h) };
          }),
        },
        {
          name: 'ruta',
          label: 'Sentido',
          type: 'select',
          defaultValue: 'a Cali',
          options: [
            { value: 'a Cali', label: 'Buenaventura → Cali' },
            { value: 'a Buenaventura', label: 'Cali → Buenaventura' },
          ],
        },
        { name: 'placa', label: 'Placa', required: true },
        { name: 'cupos', label: 'Puestos totales', type: 'number', defaultValue: '4' },
      ],
      confirmLabel: 'Publicar salida',
      onConfirm: async (v) => {
        const item = await panelActions.createCaliDeparture({
          dia: Number(v.dia ?? '1'),
          hora: v.hora ?? '05:30',
          ruta: v.ruta ?? 'a Cali',
          placa: (v.placa ?? '').trim(),
          cupos: Math.max(1, Number(v.cupos) || 4),
        });
        toast(`Salida ${item.hora} (${item.placa}) publicada para reservas.`, 'success');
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
              <RouterLink to="/cali" aria-current="page" className={styles.s12}>
                <BusFront
                  size={18}
                  strokeWidth={1.7}
                  aria-hidden="true"
                  style={{ flexShrink: '0' }}
                />
                <span className={styles.s9}>Viajes a Cali</span>
              </RouterLink>
              <RouterLink to="/masiva" className={styles.s8}>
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
              <h1 className={styles.s20}>Viajes a Cali</h1>
              <button type="button" onClick={openEncomiendaModal} className={styles.s21}>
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
                <span>Registrar encomienda</span>
              </button>
              <button type="button" onClick={openPreciosModal} className={styles.s22}>
                <span>Precios y horario</span>
              </button>
              <button type="button" onClick={openProgramarSalidaModal} className={styles.s22}>
                <Plus size={18} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
                <span>Programar salida</span>
              </button>
            </header>
            <section className={styles.s23}>
              <img src={img_1c130f49} alt="" className={styles.s24} />
              <div className={styles.s25}>
                <div className={styles.s26}>Puestos vendidos</div>
                <div className={styles.s27}>
                  {totalPuestosVendidos} de {totalCapacidad}
                </div>
              </div>
              <div className={styles.s25}>
                <div className={styles.s26}>Pasajes</div>
                <div className={styles.s27}>{copFormatter(totalPasajes)}</div>
              </div>
              <div className={styles.s25}>
                <div className={styles.s26}>Conductores, 90%</div>
                <div className={styles.s27}>{copFormatter(totalConductores90)}</div>
              </div>
              <div className={styles.s25}>
                <div className={styles.s26}>Domix, 10%</div>
                <div className={styles.s27}>{copFormatter(totalDomix10)}</div>
              </div>
            </section>
            <section>
              <h2 className={styles.s28}>Salidas y liquidación de hoy</h2>
              <div className={styles.s29}>
                <table className={['t', styles.s30].join(' ')}>
                  <thead>
                    <tr>
                      <th scope="col" className={styles.s31}>
                        Salida
                      </th>
                      <th scope="col" className={styles.s32}>
                        Placa
                      </th>
                      <th scope="col" className={styles.s33}>
                        Conductor
                      </th>
                      <th scope="col" className={styles.s34}>
                        Puestos
                      </th>
                      <th scope="col" className={styles.s35}>
                        Pasajes
                      </th>
                      <th scope="col" className={styles.s35}>
                        Su 90%
                      </th>
                      <th scope="col" className={styles.s36}>
                        Enviar en 48 h
                      </th>
                      <th scope="col" className={styles.s35}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {store.caliDepartures.map((dep, idx) => (
                      <tr key={dep.id}>
                        <th scope="row" className={styles.s37}>
                          {dep.hora}
                          <br />
                          <span className={styles.s38}>{dep.ruta}</span>
                        </th>
                        <td className={styles.s39}>
                          <div className={styles.s40}>
                            <div className={styles.s41}>{dep.placa}</div>
                            <div className={styles.s42}>
                              {dep.ruta === 'a Cali' ? 'BUENAVENTURA' : 'CALI'}
                            </div>
                          </div>
                        </td>
                        <td className={styles.s39}>{dep.conductor}</td>
                        <td className={styles.s43}>{dep.ocupacion}</td>
                        <td className={styles.s43}>{copFormatter(dep.venta)}</td>
                        <td className={styles.s43}>{copFormatter(dep.netoConductor)}</td>
                        <td className={styles.s43}>{copFormatter(dep.enviar48)}</td>
                        <td className={styles.s43}>
                          {idx === 0 || dep.enviar48 > 0 ? (
                            dep.dispersado ? (
                              <span className={styles.s44}>Dispersado</span>
                            ) : (
                              <button
                                type="button"
                                onClick={async () => {
                                  await panelActions.dispersarCaliDriver(dep.id);
                                  toast(
                                    `Dispersión registrada para ${dep.conductor} (${copFormatter(dep.enviar48)}).`,
                                    'success',
                                  );
                                }}
                                className={styles.s22}
                              >
                                <span>Dispersar</span>
                              </button>
                            )
                          ) : (
                            <span className={styles.s44}>Programada</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <th scope="row" className={styles.s45}>
                        Total
                      </th>
                      <td className={styles.s45}>
                        <br />
                      </td>
                      <td className={styles.s45}>
                        <br />
                      </td>
                      <td className={styles.s46}>
                        {totalPuestosVendidos} de {totalCapacidad}
                      </td>
                      <td className={styles.s46}>{copFormatter(totalPasajes)}</td>
                      <td className={styles.s46}>{copFormatter(totalConductores90)}</td>
                      <td className={styles.s46}>{copFormatter(totalEnv48)}</td>
                      <td className={styles.s46}>
                        <br />
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
              <p className={styles.s47}>Enviar en 48 h: abono del 30% menos el 10% de Domix.</p>
            </section>
            <QuierenViajar />

            <section>
              <h2 className={styles.s28}>Encomiendas en ruta</h2>
              <div className={styles.s29}>
                <table className={['t', styles.s48].join(' ')}>
                  <thead>
                    <tr>
                      <th scope="col" className={styles.s49}>
                        Guía
                      </th>
                      <th scope="col" className={styles.s50}>
                        Destinatario
                      </th>
                      <th scope="col" className={styles.s51}>
                        Medidas y peso
                      </th>
                      <th scope="col" className={styles.s36}>
                        Cobro
                      </th>
                      <th scope="col" className={styles.s35}>
                        Domix, 30%
                      </th>
                      <th scope="col" className={styles.s35}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {store.caliParcels.map((parcel) => (
                      <tr key={parcel.guia}>
                        <th scope="row" className={styles.s37}>
                          {parcel.guia}
                        </th>
                        <td className={styles.s39}>{parcel.destinatario}</td>
                        <td className={styles.s39}>{parcel.medidas}</td>
                        <td className={styles.s43}>{copFormatter(parcel.cobro)}</td>
                        <td className={styles.s43}>{copFormatter(parcel.domix30)}</td>
                        <td className={styles.s43}>
                          <span className={styles.s52}>{parcel.estado}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </main>
        </div>
      </div>
    </>
  );
}
