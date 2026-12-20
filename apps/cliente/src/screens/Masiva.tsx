import { crearEntregaMasiva } from '@domix/api';
import { useDomixFeedback } from '@domix/ui';
import { Fragment, useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router';
import { ArrowLeft, Minus, Plus } from 'lucide-react';
import { img_f56f6ab7 } from '@domix/assets';
import styles from './Masiva.module.css';
import { useMasivaLogic } from './Masiva.logic';

export function Masiva() {
  const { toast } = useDomixFeedback();
  const navigate = useNavigate();
  const [negocio, setNegocio] = useState('Variedades del Pacífico');
  const [contacto, setContacto] = useState(() => localStorage.getItem('domix_cliente_nombre') ?? '');
  const [nit, setNit] = useState('');
  const [whatsapp, setWhatsapp] = useState('315 555 0149');
  const [recogida, setRecogida] = useState('Centro, Calle 2 #5-14');
  const [destinos, setDestinos] = useState(
    'Centro, Cra 3 #2-10\nPueblo Nuevo\nBellavista\nIndependencia',
  );
  const {
    ahorro,
    dias,
    esc,
    franjas,
    ir1,
    ir2,
    mas,
    menos,
    p1,
    p2,
    pasoT,
    q,
    set,
    sl,
    total,
    unidad,
  } = useMasivaLogic();
  return (
    <>
      <div className={styles.s1}>
        <div className={styles.s2}>
          <RouterLink to="/" aria-label="Volver" className={styles.s3}>
            <ArrowLeft size={19} strokeWidth={1.7} aria-hidden="true" style={{ flexShrink: '0' }} />
          </RouterLink>
          <h1 className={styles.s4}>Distribución Masiva B2B</h1>
          <span className={styles.s5}>{pasoT}</span>
        </div>
        {p1 ? (
          <>
            <div className={styles.s6}>
              <div className={styles.s7}>
                <div className={styles.s8}>
                  <div className={styles.s9}>¿Cuántos paquetes?</div>
                  <div className={styles.s10}>
                    <button type="button" aria-label="Menos" onClick={menos} className={styles.s11}>
                      <Minus
                        size={18}
                        strokeWidth={1.7}
                        aria-hidden="true"
                        style={{ flexShrink: '0' }}
                      />
                    </button>
                    <span className={styles.s12}>{q}</span>
                    <button type="button" aria-label="Más" onClick={mas} className={styles.s11}>
                      <Plus
                        size={18}
                        strokeWidth={1.7}
                        aria-hidden="true"
                        style={{ flexShrink: '0' }}
                      />
                    </button>
                  </div>
                </div>
                <div className={styles.s13}>
                  <img src={img_f56f6ab7} alt="Lote de cajas" className={styles.s14} />
                </div>
              </div>
              <input
                type="range"
                min="1"
                max="60"
                value={sl}
                onChange={set}
                aria-label="Cantidad"
                className={styles.s15}
              />
              <div role="group" aria-label="Precio por volumen" className={styles.s16}>
                {(esc as any[]).map((e: any, _i: number) => (
                  <Fragment key={_i}>
                    <button
                      type="button"
                      onClick={e.pick}
                      style={{
                        border: '0',
                        font: 'inherit',
                        cursor: 'pointer',
                        textDecoration: 'none',
                        boxSizing: 'border-box',
                        flex: '1 1 0',
                        minWidth: '0',
                        borderRadius: '18px',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'flex-end',
                        textAlign: 'left',
                        padding: '12px',
                        height: `${e.h}`,
                        background: `${e.bg}`,
                        color: `${e.fg}`,
                        transition: 'background .2s',
                      }}
                    >
                      <span style={{ fontSize: '12px', fontWeight: '500', color: `${e.sub}` }}>
                        {e.r}
                      </span>
                      <span className={styles.s17}>{e.p}</span>
                    </button>
                  </Fragment>
                ))}
              </div>
              <div className={styles.s18}>
                <span className={styles.s9}>¿Cuándo pasamos?</span>
                <div className={styles.s19}>
                  {(dias as any[]).map((d: any, _i: number) => (
                    <Fragment key={_i}>
                      <button
                        type="button"
                        onClick={d.pick}
                        aria-pressed={d.on}
                        style={{
                          border: '0',
                          font: 'inherit',
                          cursor: 'pointer',
                          textDecoration: 'none',
                          boxSizing: 'border-box',
                          flex: '1 1 0',
                          minWidth: '0',
                          height: '48px',
                          borderRadius: '24px',
                          fontSize: '14px',
                          fontWeight: '600',
                          background: `${d.bg}`,
                          color: `${d.fg}`,
                        }}
                      >
                        {d.n}
                      </button>
                    </Fragment>
                  ))}
                </div>
                <div className={styles.s19}>
                  {(franjas as any[]).map((d: any, _i: number) => (
                    <Fragment key={_i}>
                      <button
                        type="button"
                        onClick={d.pick}
                        aria-pressed={d.on}
                        style={{
                          border: '0',
                          font: 'inherit',
                          cursor: 'pointer',
                          textDecoration: 'none',
                          boxSizing: 'border-box',
                          flex: '1 1 0',
                          minWidth: '0',
                          height: '62px',
                          borderRadius: '18px',
                          background: '#15293E',
                          color: '#FFFFFF',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '2px',
                          outline: `1.5px solid ${d.bd}`,
                          outlineOffset: '-1.5px',
                        }}
                      >
                        <span className={styles.s20}>{d.n}</span>
                        <span className={styles.s21}>{d.d}</span>
                      </button>
                    </Fragment>
                  ))}
                </div>
              </div>
            </div>
          </>
        ) : null}
        {p2 ? (
          <>
            <div className={styles.s22}>
              <label className={styles.s23}>
                <span className={styles.s21}>Tu negocio</span>
                <input
                  value={negocio}
                  onChange={(e) => setNegocio(e.target.value)}
                  className={styles.s24}
                />
              </label>
              <div className={styles.s25}>
                <label className={styles.s23}>
                  <span className={styles.s21}>Tu nombre</span>
                  <input
                    value={contacto}
                    onChange={(e) => setContacto(e.target.value)}
                    className={styles.s24}
                  />
                </label>
                <label className={styles.s23}>
                  <span className={styles.s21}>NIT, si tienes</span>
                  <input
                    value={nit}
                    onChange={(e) => setNit(e.target.value)}
                    className={styles.s24}
                  />
                </label>
              </div>
              <label className={styles.s23}>
                <span className={styles.s21}>WhatsApp</span>
                <input
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  className={styles.s24}
                />
              </label>
              <label className={styles.s23}>
                <span className={styles.s21}>Recogemos en</span>
                <input
                  value={recogida}
                  onChange={(e) => setRecogida(e.target.value)}
                  className={styles.s24}
                />
              </label>
              <label className={styles.s26}>
                <span className={styles.s21}>Destinos, uno por línea</span>
                <textarea
                  rows={4}
                  className={styles.s27}
                  value={destinos}
                  onChange={(e) => setDestinos(e.target.value)}
                />
              </label>
            </div>
          </>
        ) : null}
        <div className={styles.s28}>
          <div className={styles.s29}>
            <div>
              <div className={styles.s30}>
                {q}
                {' por '}
                {unidad}
              </div>
              <div className={styles.s31}>{total}</div>
            </div>
            <span className={styles.s32}>{ahorro}</span>
          </div>
          {p1 ? (
            <>
              <button type="button" onClick={ir2} className={styles.s33}>
                Seguir
              </button>
            </>
          ) : null}
          {p2 ? (
            <>
              <div className={styles.s19}>
                <button type="button" onClick={ir1} aria-label="Volver" className={styles.s34}>
                  <ArrowLeft
                    size={20}
                    strokeWidth={1.7}
                    aria-hidden="true"
                    style={{ flexShrink: '0' }}
                  />
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const code = `MAS-${Math.floor(100000 + Math.random() * 899999)}`;
                    await crearEntregaMasiva({
                      empresa: negocio,
                      contacto,
                      nit,
                      whatsapp,
                      recogida,
                      destinos,
                      cantidad: q,
                      total,
                    }).catch(() => undefined);
                    toast(`Lote ${code} agendado (${q} envíos · ${total}).`, 'success');
                    navigate('/pedidos');
                  }}
                  className={styles.s35}
                >
                  Agendar recogida
                </button>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </>
  );
}
