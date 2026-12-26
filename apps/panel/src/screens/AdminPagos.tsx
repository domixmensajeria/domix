import { copFormatter, desgloseFinancieroServicio } from '@domix/core';
import { useDomixFeedback } from '@domix/ui';
import { useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { Banknote, BusFront, Check, LayoutDashboard } from 'lucide-react';
import { domix_logo_blanco } from '@domix/assets';
import { panelActions, usePanelStore, type PanelPayout48h } from '../lib/panelStore';
import { NavBadge, SesionIniciales, SesionNombre, SesionRol } from '../lib/PanelShell';
import styles from './AdminPagos.module.css';

export function AdminPagos() {
  const store = usePanelStore();
  const { openModal, toast } = useDomixFeedback();
  const [bono, setBono] = useState(true);
  const [montoText, setMontoText] = useState('$5.000');
  const [motivoText, setMotivoText] = useState('Bono de puntualidad Domix');
  const [guardandoTipo, setGuardandoTipo] = useState<string | null>(null);
  const [simServicio, setSimServicio] = useState('domicilio');
  const [simTicket, setSimTicket] = useState('8000');
  const [simPasarela, setSimPasarela] = useState(true);
  const [simIva, setSimIva] = useState(true);

  const simRow =
    store.commissions.find((c) => c.serviceType === simServicio) ?? store.commissions[0];
  const simDesglose = desgloseFinancieroServicio({
    totalCliente: Number.parseInt(simTicket.replace(/[^\d]/g, ''), 10) || 0,
    courierPct: simRow?.courierPct ?? 60,
    pagoPorPasarela: simPasarela,
    incluirReservaIva: simIva,
  });

  const bolsaProvisiones = store.orders.reduce(
    (acc, o) => {
      const pct = store.commissions.find((c) => c.serviceType === o.service)?.courierPct ?? 60;
      const d = desgloseFinancieroServicio({
        totalCliente: o.totalCop,
        courierPct: pct,
        pagoPorPasarela: o.payment === 'Wompi' || o.payment === 'Pasarela',
        incluirReservaIva: simIva,
      });
      acc.bruto += d.ingresoBrutoDomix;
      acc.wompi += d.comisionWompi;
      acc.gmf += d.gmf4x1000;
      acc.iva += d.reservaIva;
      acc.neto += d.utilidadNetaDomix;
      return acc;
    },
    { bruto: 0, wompi: 0, gmf: 0, iva: 0, neto: 0 },
  );

  const desc = !bono;
  const b1 = bono ? '#3A3A3E' : 'transparent';
  const b2 = desc ? '#3A3A3E' : 'transparent';
  const mot = bono ? motivoText : 'Descuento por ajuste de caja';
  const go = bono ? 'Abonar saldo' : 'Aplicar descuento';

  const pendingTotal = store.payouts
    .filter((p) => !p.dispersado)
    .reduce((sum, p) => sum + p.monto, 0);

  const pagosPorMetodo = {
    wallet: store.orders.filter((o) => o.payment === 'Saldo Domix').length,
    pasarela: store.orders.filter((o) => o.payment === 'Wompi' || o.payment === 'Pasarela').length,
    efectivo: store.orders.filter((o) => o.payment === 'Efectivo').length,
  };

  const selectedWallet =
    store.walletTargets.find((w) => w.id === store.selectedWalletId) ?? store.walletTargets[0];

  const filteredWallets = store.walletQuery.trim()
    ? store.walletTargets.filter(
        (w) =>
          w.name.toLowerCase().includes(store.walletQuery.toLowerCase()) ||
          w.phone.includes(store.walletQuery.trim()),
      )
    : store.walletTargets;

  const handleDownloadCsv = () => {
    const header = 'Conductor,Cuenta,VenceEn,MontoCOP,Estado,Referencia';
    const rows = store.payouts.map((p) =>
      [
        p.conductor,
        p.cuenta,
        p.vence,
        p.monto,
        p.dispersado ? 'Dispersado' : 'Pendiente',
        p.referencia ?? '',
      ].join(','),
    );
    const csv = `\uFEFF${[header, ...rows].join('\n')}`;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `domix-pagos-48h-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast('Reporte CSV de dispersiones 48 h descargado.', 'success');
  };

  const openDispersarModal = (payout: PanelPayout48h) => {
    openModal({
      badge: `Dispersión 48 h · ${payout.cuenta}`,
      title: `Registrar giro a ${payout.conductor}`,
      subtitle: payout.servicio,
      summaryRows: [
        { label: 'Conductor', value: payout.conductor },
        { label: 'Destino', value: payout.cuenta },
        { label: 'Monto neto', value: copFormatter(payout.monto) },
      ],
      fields: [
        {
          name: 'referencia',
          label: 'Comprobante o referencia bancaria',
          defaultValue: `NEQ-${String(payout.monto).padStart(6, '0')}`,
          required: true,
        },
      ],
      confirmLabel: 'Confirmar dispersión',
      onConfirm: async (v) => {
        await panelActions.dispersarPayout(payout.id, v.referencia);
        toast(
          `Dispersión de ${copFormatter(payout.monto)} a ${payout.conductor} registrada.`,
          'success',
        );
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
              <RouterLink to="/pagos" aria-current="page" className={styles.s12}>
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
              <h1 className={styles.s20}>Pagos y dispersión 48 h</h1>
              <button type="button" onClick={handleDownloadCsv} className={styles.s21}>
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
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                  <polyline points="7 10 12 15 17 10"></polyline>
                  <line x1="12" x2="12" y1="15" y2="3"></line>
                </svg>
                <span>Descargar</span>
              </button>
              <button
                type="button"
                onClick={async () => {
                  const count = await panelActions.dispersarVencidos();
                  toast(
                    count > 0
                      ? `${count} giro(s) urgentes dispersados y conciliados.`
                      : 'No hay giros urgentes pendientes.',
                    count > 0 ? 'success' : 'info',
                  );
                }}
                className={styles.s22}
              >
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
                  <path d="M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z"></path>
                  <path d="m21.854 2.147-10.94 10.939"></path>
                </svg>
                <span>Dispersar lo vencido</span>
              </button>
            </header>
            <div className={styles.s23}>
              <section className={styles.s24}>
                <div className={styles.s25}>
                  <h2 className={styles.s26}>Por dispersar</h2>
                  <span className={styles.s27}>{copFormatter(pendingTotal)}</span>
                </div>
                <div className={styles.s28}>
                  <table className={['t', styles.s29].join(' ')}>
                    <thead>
                      <tr>
                        <th scope="col" className={styles.s30}>
                          Conductor
                        </th>
                        <th scope="col" className={styles.s31}>
                          Cuenta
                        </th>
                        <th scope="col" className={styles.s31}>
                          Vence en
                        </th>
                        <th scope="col" className={styles.s32}>
                          Saldo
                        </th>
                        <th scope="col" className={styles.s32}></th>
                      </tr>
                    </thead>
                    <tbody>
                      {store.payouts.map((payout, idx) => (
                        <tr key={payout.id}>
                          <th scope="row" className={styles.s33}>
                            {payout.conductor}
                          </th>
                          <td className={styles.s34}>{payout.cuenta}</td>
                          <td className={styles.s34}>
                            <div className={styles.s35}>
                              <span className={styles.s36}>
                                <span
                                  className={
                                    idx === 0
                                      ? styles.s37
                                      : idx === 1
                                        ? styles.s39
                                        : idx === 2
                                          ? styles.s40
                                          : styles.s41
                                  }
                                ></span>
                              </span>
                              <span>{payout.dispersado ? 'Dispersado' : payout.vence}</span>
                            </div>
                          </td>
                          <td className={styles.s38}>{copFormatter(payout.monto)}</td>
                          <td className={styles.s38}>
                            {payout.dispersado ? (
                              <span style={{ fontSize: 12, fontWeight: 700, color: '#6FD39F' }}>
                                ✓ {payout.referencia}
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => openDispersarModal(payout)}
                                className={payout.urgente ? styles.s22 : styles.s21}
                              >
                                <span>Registrar</span>
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr>
                        <th scope="row" className={styles.s42}>
                          Total
                        </th>
                        <td className={styles.s42}>
                          <br />
                        </td>
                        <td className={styles.s42}>
                          <br />
                        </td>
                        <td className={styles.s43}>{copFormatter(pendingTotal)}</td>
                        <td className={styles.s43}>
                          <br />
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
                <h2 className={styles.s44}>Porcentaje del conductor (editable por servicio)</h2>
                <div className={styles.s28}>
                  <table className={['t', styles.s45].join(' ')}>
                    <thead>
                      <tr>
                        <th scope="col" className={styles.s46}>
                          Servicio
                        </th>
                        <th scope="col" className={styles.s47}>
                          Conductor %
                        </th>
                        <th scope="col" className={styles.s47}>
                          Domix %
                        </th>
                        <th scope="col" className={styles.s32}></th>
                      </tr>
                    </thead>
                    <tbody>
                      {store.commissions.map((row) => (
                        <tr key={row.serviceType}>
                          <th scope="row" className={styles.s33}>
                            {row.label}{' '}
                            <span style={{ fontWeight: 500, fontSize: 11.5, color: '#A3A3A6' }}>
                              · {row.group}
                            </span>
                          </th>
                          <td className={styles.s38}>
                            <input
                              type="number"
                              min={0}
                              max={100}
                              step={1}
                              value={row.courierPct}
                              aria-label={`Porcentaje conductor ${row.label}`}
                              onChange={(e) => {
                                const val = Number.parseFloat(e.target.value);
                                panelActions.updateCommissionPct(
                                  row.serviceType,
                                  Number.isFinite(val) ? val : 0,
                                );
                              }}
                              style={{
                                width: 68,
                                padding: '6px 8px',
                                borderRadius: 10,
                                border: '1px solid #3A3A3E',
                                background: '#161618',
                                color: '#F5F5F4',
                                font: 'inherit',
                                fontSize: 13.5,
                                fontWeight: 700,
                                textAlign: 'right',
                              }}
                            />
                          </td>
                          <td className={styles.s38}>
                            {Math.max(0, Math.round((100 - row.courierPct) * 100) / 100)}%
                          </td>
                          <td className={styles.s38}>
                            <button
                              type="button"
                              disabled={guardandoTipo === row.serviceType}
                              onClick={async () => {
                                setGuardandoTipo(row.serviceType);
                                try {
                                  await panelActions.saveCommission(
                                    row.serviceType,
                                    row.courierPct,
                                  );
                                  toast(
                                    `${row.label}: ${row.courierPct}% conductor / ${100 - row.courierPct}% Domix guardado.`,
                                    'success',
                                  );
                                } catch (err) {
                                  toast(
                                    err instanceof Error
                                      ? err.message
                                      : 'No pudimos guardar este porcentaje.',
                                    'warn',
                                  );
                                } finally {
                                  setGuardandoTipo(null);
                                }
                              }}
                              className={styles.s21}
                              style={{ padding: '6px 12px', fontSize: 12.5 }}
                            >
                              <span>
                                {guardandoTipo === row.serviceType ? 'Guardando…' : 'Guardar'}
                              </span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p style={{ margin: '10px 0 0', fontSize: 12.5, color: '#A3A3A6' }}>
                  Cada cambio se guarda en base de datos y actualiza al instante lo que ve el
                  conductor en su app. Domicilios, mandados y distribución masiva comparten regla
                  base 60/40 (independiente y editable).
                  <br />
                  Pedidos cargados por medio de pago — Saldo Domix:{' '}
                  <b style={{ color: '#F5F5F4' }}>{pagosPorMetodo.wallet}</b> · Pasarela en línea:{' '}
                  <b style={{ color: '#F5F5F4' }}>{pagosPorMetodo.pasarela}</b> · Efectivo:{' '}
                  <b style={{ color: '#F5F5F4' }}>{pagosPorMetodo.efectivo}</b>
                </p>

                <div
                  style={{
                    marginTop: 18,
                    padding: 16,
                    borderRadius: 18,
                    background: '#161618',
                    border: '1px solid #2A2A2D',
                    display: 'grid',
                    gap: 12,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: 10,
                      flexWrap: 'wrap',
                    }}
                  >
                    <div>
                      <b style={{ fontSize: 15, color: '#F5F5F4' }}>
                        Ingreso bruto Domix y provisiones por servicio
                      </b>
                      <p style={{ margin: '2px 0 0', fontSize: 12, color: '#A3A3A6' }}>
                        El {simDesglose.domixBrutoPct}% es ingreso bruto — no utilidad neta. Separa
                        pasarela, 4×1000 y reserva fiscal (IVA 19%) desde cada venta.
                      </p>
                    </div>
                    <span
                      style={{
                        alignSelf: 'flex-start',
                        padding: '4px 10px',
                        borderRadius: 999,
                        fontSize: 12,
                        fontWeight: 700,
                        background: 'rgba(124,194,67,0.16)',
                        color: '#9BE061',
                      }}
                    >
                      Neto est. {simDesglose.margenNetoPct}%
                    </span>
                  </div>

                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                    <select
                      aria-label="Servicio a simular"
                      value={simServicio}
                      onChange={(e) => setSimServicio(e.target.value)}
                      style={{
                        padding: '8px 10px',
                        borderRadius: 10,
                        border: '1px solid #3A3A3E',
                        background: '#0B0B0C',
                        color: '#F5F5F4',
                        font: 'inherit',
                        fontSize: 13,
                      }}
                    >
                      {store.commissions.map((c) => (
                        <option key={c.serviceType} value={c.serviceType}>
                          {c.label} ({c.courierPct}%/{100 - c.courierPct}%)
                        </option>
                      ))}
                    </select>
                    <input
                      aria-label="Valor del servicio en COP"
                      value={simTicket}
                      onChange={(e) => setSimTicket(e.target.value.replace(/[^\d]/g, ''))}
                      placeholder="8000"
                      style={{
                        width: 110,
                        padding: '8px 10px',
                        borderRadius: 10,
                        border: '1px solid #3A3A3E',
                        background: '#0B0B0C',
                        color: '#F5F5F4',
                        font: 'inherit',
                        fontSize: 13,
                        fontWeight: 700,
                      }}
                    />
                    <label
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        fontSize: 12.5,
                        color: '#D6DBE0',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={simPasarela}
                        onChange={(e) => setSimPasarela(e.target.checked)}
                      />
                      Pasarela (3,65% + $700)
                    </label>
                    <label
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        fontSize: 12.5,
                        color: '#D6DBE0',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={simIva}
                        onChange={(e) => setSimIva(e.target.checked)}
                      />
                      Reserva IVA (19%)
                    </label>
                  </div>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
                      gap: 8,
                    }}
                  >
                    {[
                      {
                        k: `Conductor (${simDesglose.courierPct}%)`,
                        v: copFormatter(simDesglose.pagoConductor),
                        c: '#F5F5F4',
                      },
                      {
                        k: `Ingreso bruto Domix (${simDesglose.domixBrutoPct}%)`,
                        v: copFormatter(simDesglose.ingresoBrutoDomix),
                        c: '#EBD9BC',
                      },
                      {
                        k: 'Comisión Wompi',
                        v: `-${copFormatter(simDesglose.comisionWompi)}`,
                        c: '#FF8A75',
                      },
                      {
                        k: '4×1000 (0,4%)',
                        v: `-${copFormatter(simDesglose.gmf4x1000)}`,
                        c: '#FF8A75',
                      },
                      {
                        k: 'Reserva IVA (19%)',
                        v: `-${copFormatter(simDesglose.reservaIva)}`,
                        c: '#F2C97D',
                      },
                      {
                        k: 'Utilidad neta real',
                        v: copFormatter(simDesglose.utilidadNetaDomix),
                        c: '#9BE061',
                      },
                    ].map((it) => (
                      <div
                        key={it.k}
                        style={{
                          padding: '9px 10px',
                          borderRadius: 12,
                          background: '#0B0B0C',
                          border: '1px solid #232326',
                        }}
                      >
                        <div style={{ fontSize: 11, color: '#A3A3A6' }}>{it.k}</div>
                        <div style={{ fontSize: 14.5, fontWeight: 800, color: it.c, marginTop: 2 }}>
                          {it.v}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div
                    style={{
                      paddingTop: 10,
                      borderTop: '1px solid #232326',
                      fontSize: 12,
                      color: '#A3A3A6',
                    }}
                  >
                    Bolsa acumulada (pedidos cargados en panel): Ingreso bruto{' '}
                    <b style={{ color: '#EBD9BC' }}>{copFormatter(bolsaProvisiones.bruto)}</b> ·
                    Wompi <b style={{ color: '#FF8A75' }}>{copFormatter(bolsaProvisiones.wompi)}</b>{' '}
                    · 4×1000{' '}
                    <b style={{ color: '#FF8A75' }}>{copFormatter(bolsaProvisiones.gmf)}</b> ·
                    Reserva IVA{' '}
                    <b style={{ color: '#F2C97D' }}>{copFormatter(bolsaProvisiones.iva)}</b> · Neto
                    real <b style={{ color: '#9BE061' }}>{copFormatter(bolsaProvisiones.neto)}</b>
                  </div>
                </div>
              </section>
              <section className={styles.s48}>
                <h2 className={styles.s26}>Bono o descuento</h2>
                <label className={styles.s49}>
                  <span className={styles.s50}>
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
                      <circle cx="11" cy="11" r="8"></circle>
                      <path d="m21 21-4.3-4.3"></path>
                    </svg>
                  </span>
                  <input
                    value={store.walletQuery}
                    onChange={(e) => panelActions.setWalletQuery(e.target.value)}
                    aria-label="Buscar conductor o cliente"
                    className={styles.s51}
                  />
                </label>
                {filteredWallets.slice(0, 2).map((target) => {
                  const selected = target.id === selectedWallet?.id;
                  const initials = target.name
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((p) => p[0])
                    .join('');
                  return (
                    <button
                      key={target.id}
                      type="button"
                      onClick={() => panelActions.selectWalletTarget(target.id)}
                      className={styles.s52}
                      style={{
                        border: selected ? '1.5px solid #7CC243' : '1px solid transparent',
                        cursor: 'pointer',
                        width: '100%',
                        textAlign: 'left',
                      }}
                    >
                      <span className={styles.s53}>{initials}</span>
                      <div className={styles.s15}>
                        <div className={styles.s54}>{target.name}</div>
                        <div className={styles.s55}>
                          {target.kind === 'cliente' ? 'Cliente' : 'Repartidor'}, saldo{' '}
                          {copFormatter(target.balance)}
                        </div>
                      </div>
                      {selected ? (
                        <Check
                          size={20}
                          strokeWidth={1.7}
                          aria-hidden="true"
                          style={{ flexShrink: '0' }}
                        />
                      ) : null}
                    </button>
                  );
                })}
                <div role="group" aria-label="Tipo" className={styles.s56}>
                  <button
                    type="button"
                    onClick={() => setBono(true)}
                    aria-pressed={bono}
                    style={{
                      border: '0',
                      font: 'inherit',
                      cursor: 'pointer',
                      textDecoration: 'none',
                      boxSizing: 'border-box',
                      flex: '1 1 0',
                      minWidth: '0',
                      height: '44px',
                      borderRadius: '22px',
                      fontSize: '14px',
                      fontWeight: '600',
                      color: '#F5F5F4',
                      background: `${b1}`,
                    }}
                  >
                    Abonar
                  </button>
                  <button
                    type="button"
                    onClick={() => setBono(false)}
                    aria-pressed={desc}
                    style={{
                      border: '0',
                      font: 'inherit',
                      cursor: 'pointer',
                      textDecoration: 'none',
                      boxSizing: 'border-box',
                      flex: '1 1 0',
                      minWidth: '0',
                      height: '44px',
                      borderRadius: '22px',
                      fontSize: '14px',
                      fontWeight: '600',
                      color: '#F5F5F4',
                      background: `${b2}`,
                    }}
                  >
                    Descontar
                  </button>
                </div>
                <label className={styles.s57}>
                  <span className={styles.s58}>Monto</span>
                  <input
                    value={montoText}
                    onChange={(e) => setMontoText(e.target.value)}
                    className={styles.s59}
                  />
                </label>
                <label className={styles.s57}>
                  <span className={styles.s58}>Motivo, lo verá en su pantalla</span>
                  <input
                    value={mot}
                    onChange={(e) => setMotivoText(e.target.value)}
                    className={styles.s60}
                  />
                </label>
                <button
                  type="button"
                  onClick={async () => {
                    const digits = Number.parseInt(montoText.replace(/[^\d]/g, ''), 10) || 0;
                    if (digits <= 0) {
                      toast('Ingresa un monto mayor a $0.', 'warn');
                      return;
                    }
                    if (!selectedWallet) {
                      toast('Busca y elige a quién abonar o descontar.', 'warn');
                      return;
                    }
                    const signed = bono ? digits : -digits;
                    const updated = await panelActions.applyWalletAdjustment(
                      selectedWallet.id,
                      signed,
                      mot,
                    );
                    if (updated) {
                      toast(
                        `${bono ? 'Bono' : 'Descuento'} de ${copFormatter(digits)} aplicado a ${updated.name}. Nuevo saldo: ${copFormatter(updated.balance)}.`,
                        'success',
                      );
                    }
                  }}
                  className={styles.s61}
                >
                  {go}
                </button>
              </section>
            </div>
          </main>
        </div>
      </div>
    </>
  );
}
