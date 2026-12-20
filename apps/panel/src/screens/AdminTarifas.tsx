import { copFormatter } from '@domix/core';
import { useDomixFeedback } from '@domix/ui';
import { Link as RouterLink } from 'react-router';
import { Banknote, BusFront, Check, LayoutDashboard, MapPin } from 'lucide-react';
import { domix_logo_blanco } from '@domix/assets';
import {
  computeMandadoPreview,
  panelActions,
  usePanelStore,
  type PanelRateRow,
} from '../lib/panelStore';
import { NavBadge, SesionIniciales, SesionNombre, SesionRol } from '../lib/PanelShell';
import styles from './AdminTarifas.module.css';

function parseMoney(input: string, fallback: number): number {
  const digits = input.replace(/[^\d]/g, '');
  if (!digits) return fallback;
  return Number.parseInt(digits, 10) || fallback;
}

export function AdminTarifas() {
  const store = usePanelStore();
  const { toast } = useDomixFeedback();
  const mandadoQuote = computeMandadoPreview(store);
  const { turbo, noche, lluvia, surge } = store.surcharges;
  const simKm = store.simDistanceKm;
  const simWait = store.simWaitMinutes;
  const mandadoRate = store.rates.find((r) => r.key === 'mandado');
  const con = copFormatter(
    Math.round(mandadoQuote.totalWithSurcharges * ((mandadoRate?.courierPct ?? 60) / 100)),
  );
  const dom = copFormatter(
    mandadoQuote.totalWithSurcharges -
      Math.round(mandadoQuote.totalWithSurcharges * ((mandadoRate?.courierPct ?? 60) / 100)),
  );
  const eta = Math.max(12, Math.round(10 + simKm * 2.5));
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
              <RouterLink to="/pagos" className={styles.s8}>
                <Banknote
                  size={18}
                  strokeWidth={1.7}
                  aria-hidden="true"
                  style={{ flexShrink: '0' }}
                />
                <span className={styles.s9}>Pagos y 48 h</span>
              </RouterLink>
              <RouterLink to="/despacho" aria-current="page" className={styles.s12}>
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
              <h1 className={styles.s20}>Tarifas y Turbo</h1>
              <button
                type="button"
                onClick={() => {
                  const next = store.branch === 'Buenaventura' ? 'Cali' : 'Buenaventura';
                  panelActions.setBranch(next);
                  toast(`Tarifario cambiado a sede ${next}.`, 'info');
                }}
                className={styles.s21}
              >
                <MapPin
                  size={18}
                  strokeWidth={1.7}
                  aria-hidden="true"
                  style={{ flexShrink: '0' }}
                />
                <span>{store.branch}</span>
              </button>
              <button
                type="button"
                onClick={async () => {
                  await panelActions.saveRates();
                  toast(`Tarifas y recargos de ${store.branch} guardados.`, 'success');
                }}
                className={styles.s22}
              >
                <Check size={18} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
                <span>Guardar cambios</span>
              </button>
            </header>
            <section>
              <h2 className={styles.s23}>Cada servicio con su tarifa</h2>
              <div className={styles.s24}>
                <table className={['t', styles.s25].join(' ')}>
                  <thead>
                    <tr>
                      <th scope="col" className={styles.s26}>
                        Servicio
                      </th>
                      <th scope="col" className={styles.s27}>
                        Base
                      </th>
                      <th scope="col" className={styles.s28}>
                        Km o min incl.
                      </th>
                      <th scope="col" className={styles.s27}>
                        Km adicional
                      </th>
                      <th scope="col" className={styles.s27}>
                        Mínima / Espera
                      </th>
                      <th scope="col" className={styles.s28}>
                        Conductor
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {store.rates.map((row: PanelRateRow) => {
                      const isMandado = row.key === 'mandado';
                      return (
                        <tr key={row.key}>
                          <th scope="row" className={styles.s29}>
                            {row.key === 'mandado' ? 'Mandado (15 min)' : row.label}
                          </th>
                          <td className={styles.s30}>
                            <input
                              value={copFormatter(row.base)}
                              onChange={(e) =>
                                panelActions.updateRateField(
                                  row.key,
                                  'base',
                                  parseMoney(e.target.value, row.base),
                                )
                              }
                              aria-label={`${row.label} base`}
                              className={styles.s31}
                            />
                          </td>
                          <td className={styles.s30}>
                            <input
                              value={
                                isMandado
                                  ? `${row.waitMinutesIncluded ?? 15} min`
                                  : String(row.baseKm)
                              }
                              onChange={(e) =>
                                panelActions.updateRateField(
                                  row.key,
                                  isMandado ? 'waitMinutesIncluded' : 'baseKm',
                                  parseMoney(
                                    e.target.value,
                                    isMandado ? (row.waitMinutesIncluded ?? 15) : row.baseKm,
                                  ),
                                )
                              }
                              aria-label={`${row.label} incluidos`}
                              className={styles.s31}
                            />
                          </td>
                          <td className={styles.s30}>
                            <input
                              value={copFormatter(row.perKm)}
                              onChange={(e) =>
                                panelActions.updateRateField(
                                  row.key,
                                  'perKm',
                                  parseMoney(e.target.value, row.perKm),
                                )
                              }
                              aria-label={`${row.label} km adicional`}
                              className={styles.s31}
                            />
                          </td>
                          <td className={styles.s30}>
                            <input
                              value={copFormatter(
                                isMandado ? (row.waitPerMinute ?? 250) : row.minFare,
                              )}
                              onChange={(e) =>
                                panelActions.updateRateField(
                                  row.key,
                                  isMandado ? 'waitPerMinute' : 'minFare',
                                  parseMoney(
                                    e.target.value,
                                    isMandado ? (row.waitPerMinute ?? 250) : row.minFare,
                                  ),
                                )
                              }
                              aria-label={`${row.label} extra`}
                              className={styles.s31}
                            />
                          </td>
                          <td className={styles.s30}>
                            <input
                              value={`${row.courierPct}%`}
                              onChange={(e) =>
                                panelActions.updateRateField(
                                  row.key,
                                  'courierPct',
                                  Math.min(100, parseMoney(e.target.value, row.courierPct)),
                                )
                              }
                              aria-label={`${row.label} conductor`}
                              className={styles.s31}
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <p className={styles.s32}>
                Mandado oficial: Base 15 min ($5.000) + Km × $1.200 + min extra × $250 (reparto
                60% conductor / 40% Domix). Placa blanca editable aquí para ajuste 2027 ($70.000
                actual · 30% online / 70% al conductor · 90% conductor / 10% Domix). Puntos Domix:
                1 pt por cada $2.000 · $20/pt (1% cashback) · vigencia 60 días.
              </p>
            </section>
            <div className={styles.s33}>
              <section className={styles.s34}>
                <h2 className={styles.s35}>Recargos</h2>
                <div className={styles.s36}>
                  <div className={styles.s15}>
                    <div className={styles.s37}>Domix Turbo</div>
                    <div className={styles.s38}>
                      Recargo express vigente: $3.500, radio 3 km, menos de 20 min
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-label="Domix Turbo"
                    aria-checked={turbo}
                    onClick={() => panelActions.toggleSurcharge('turbo')}
                    style={{
                      border: '0',
                      font: 'inherit',
                      cursor: 'pointer',
                      textDecoration: 'none',
                      boxSizing: 'border-box',
                      position: 'relative',
                      width: '52px',
                      height: '32px',
                      borderRadius: '16px',
                      flexShrink: '0',
                      padding: '0',
                      background: turbo ? '#7CC243' : '#3A3A3E',
                    }}
                  >
                    <span
                      style={{
                        position: 'absolute',
                        top: '2px',
                        width: '28px',
                        height: '28px',
                        borderRadius: '14px',
                        background: '#FFFFFF',
                        left: turbo ? '22px' : '2px',
                      }}
                    ></span>
                  </button>
                </div>
                <div className={styles.s36}>
                  <div className={styles.s15}>
                    <div className={styles.s37}>Nocturno</div>
                    <div className={styles.s38}>20% entre 10 p. m. y 5:59 a. m.</div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-label="Nocturno"
                    aria-checked={noche}
                    onClick={() => panelActions.toggleSurcharge('noche')}
                    style={{
                      border: '0',
                      font: 'inherit',
                      cursor: 'pointer',
                      textDecoration: 'none',
                      boxSizing: 'border-box',
                      position: 'relative',
                      width: '52px',
                      height: '32px',
                      borderRadius: '16px',
                      flexShrink: '0',
                      padding: '0',
                      background: noche ? '#7CC243' : '#3A3A3E',
                    }}
                  >
                    <span
                      style={{
                        position: 'absolute',
                        top: '2px',
                        width: '28px',
                        height: '28px',
                        borderRadius: '14px',
                        background: '#FFFFFF',
                        left: noche ? '22px' : '2px',
                      }}
                    ></span>
                  </button>
                </div>
                <div className={styles.s36}>
                  <div className={styles.s15}>
                    <div className={styles.s37}>Lluvia</div>
                    <div className={styles.s38}>$2.500 fijos</div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-label="Lluvia"
                    aria-checked={lluvia}
                    onClick={() => panelActions.toggleSurcharge('lluvia')}
                    style={{
                      border: '0',
                      font: 'inherit',
                      cursor: 'pointer',
                      textDecoration: 'none',
                      boxSizing: 'border-box',
                      position: 'relative',
                      width: '52px',
                      height: '32px',
                      borderRadius: '16px',
                      flexShrink: '0',
                      padding: '0',
                      background: lluvia ? '#7CC243' : '#3A3A3E',
                    }}
                  >
                    <span
                      style={{
                        position: 'absolute',
                        top: '2px',
                        width: '28px',
                        height: '28px',
                        borderRadius: '14px',
                        background: '#FFFFFF',
                        left: lluvia ? '22px' : '2px',
                      }}
                    ></span>
                  </button>
                </div>
                <div className={styles.s39}>
                  <div className={styles.s40}>
                    <span>Demanda</span>
                    <span className={styles.s41}>{surge.toFixed(1)}x</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="2"
                    step="0.1"
                    value={surge}
                    onChange={(e) => panelActions.setSurge(Number.parseFloat(e.target.value) || 1)}
                    aria-label="Multiplicador de demanda"
                    className={styles.s42}
                  />
                </div>
              </section>
              <section className={styles.s43}>
                <h2 className={styles.s35}>Prueba una cotización (Mandado 15 min)</h2>
                <label className={styles.s44}>
                  <span className={styles.s45}>
                    <span>Distancia del recorrido</span>
                    <span className={styles.s46}>{simKm} km</span>
                  </span>
                  <input
                    type="range"
                    min="1"
                    max="15"
                    step="0.5"
                    value={simKm}
                    onChange={(e) =>
                      panelActions.setSimValues(Number.parseFloat(e.target.value) || 1, simWait)
                    }
                    className={styles.s47}
                  />
                </label>
                <label className={styles.s44}>
                  <span className={styles.s45}>
                    <span>Tiempo en comercio / compra</span>
                    <span className={styles.s46}>
                      {simWait} min ({mandadoQuote.extraWaitMinutes} extra)
                    </span>
                  </span>
                  <input
                    type="range"
                    min="0"
                    max="60"
                    step="5"
                    value={simWait}
                    onChange={(e) =>
                      panelActions.setSimValues(simKm, Number.parseInt(e.target.value, 10) || 0)
                    }
                    className={styles.s47}
                  />
                </label>
                <div className={styles.s48}>{copFormatter(mandadoQuote.totalWithSurcharges)}</div>
                <div style={{ fontSize: 12, color: '#A3A3A6', marginBottom: 8 }}>
                  Base {copFormatter(mandadoQuote.baseFare)} + {simKm} km (
                  {copFormatter(mandadoQuote.distanceFee)}) + {mandadoQuote.extraWaitMinutes} min (
                  {copFormatter(mandadoQuote.waitFee)})
                </div>
                <div className={styles.s49}>
                  <span>
                    {'Conductor '}
                    <b className={styles.s46}>{con}</b>
                  </span>
                  <span>
                    {'Domix '}
                    <b className={styles.s46}>{dom}</b>
                  </span>
                  <span>
                    {'Llega en '}
                    <b className={styles.s46}>
                      {eta}
                      {' min'}
                    </b>
                  </span>
                </div>
              </section>
            </div>
          </main>
        </div>
      </div>
    </>
  );
}
