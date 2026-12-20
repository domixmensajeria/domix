import { BarraFlotante } from '../lib/BarraFlotante';
import { copFormatter, cotizarAlmacenamientoB2B } from '@domix/core';
import { trackDomixEvent, trackWhatsAppClick, useDomixFeedback } from '@domix/ui';
import { useState, type FormEvent } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Check,
  MapPin,
  Minus,
  Package,
  Plus,
  ScanLine,
  Search,
  Warehouse,
  X,
} from 'lucide-react';
import { img_49809b3d, img_f56f6ab7, pide_caja, pide_mano, pide_repartidor } from '@domix/assets';
import { PedidoActivo } from '../lib/pedidoActivo';
import { rutaDeCodigo } from '../lib/servicio';
import styles from './Logistica.module.css';

interface B2bPreset {
  id: 'emprendedor' | 'pro' | 'importador';
  name: string;
  units: number;
  tag: string;
  img: string;
}

const B2B_PRESETS: readonly B2bPreset[] = [
  { id: 'emprendedor', name: 'Emprendedor', units: 50, tag: '50 uds', img: img_49809b3d },
  { id: 'pro', name: 'Tienda Pro', units: 100, tag: '100 uds', img: img_f56f6ab7 },
  { id: 'importador', name: 'Importador', units: 300, tag: '300+ uds', img: img_f56f6ab7 },
];

export function Logistica() {
  const [trackingCode, setTrackingCode] = useState('');
  const [showB2bDrawer, setShowB2bDrawer] = useState(false);
  const [b2bUnits, setB2bUnits] = useState(100);
  const [b2bCity, setB2bCity] = useState<'Buenaventura' | 'Cali'>('Buenaventura');
  const [b2bProduct, setB2bProduct] = useState('');
  const navigate = useNavigate();
  const { toast } = useDomixFeedback();

  const handleTrack = (rawCode: string) => {
    const code = rawCode.trim();
    if (!code) {
      toast('Escribe el código que te llegó por mensaje.', 'warn');
      return;
    }
    trackDomixEvent({ eventName: 'Search', metadata: { code, section: 'logistica' } });
    navigate(rutaDeCodigo(code));
  };

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    handleTrack(trackingCode);
  };

  const b2bQuote = cotizarAlmacenamientoB2B({
    unidadesAlmacenadas: Math.max(1, b2bUnits),
    tarifaUnidadMes: 1000,
    despachosEstimados: 15,
    tarifaDomicilioUnitario: 6000,
  });

  const handleB2bWhatsApp = (e: FormEvent) => {
    e.preventDefault();
    const uds = Math.max(1, Math.round(b2bUnits) || 100);
    const prod = b2bProduct.trim() || 'mercancía de tienda';
    const msg = `Hola Domix, quiero cotizar Almacenamiento y Distribución en ${b2bCity} para ${uds} unidades de "${prod}" (estimado bodegaje ${copFormatter(b2bQuote.costoBodegajeMes)}/mes + despachos desde $6.000).`;
    const waHref = `https://wa.me/573157924906?text=${encodeURIComponent(msg)}`;
    trackWhatsAppClick({
      href: waHref,
      label: 'Cotizar Almacenamiento B2B',
      section: 'logistica',
    });
    toast('Abriendo asesor comercial por WhatsApp para finalizar tu cotización.', 'success');
    setShowB2bDrawer(false);
    window.open(waHref, '_blank', 'noopener');
  };

  return (
    <div className={styles.page}>
      <div className={styles.scrollWrap}>
        <header className={styles.topBar}>
          <div className={styles.brandRow}>
            <RouterLink to="/" aria-label="Volver al inicio" className={styles.bellBtn}>
              <ArrowLeft size={18} />
            </RouterLink>
            <div>
              <h1 className={styles.title}>Logística</h1>
              <p className={styles.subtitle}>Buenaventura ⇄ Cali</p>
            </div>
          </div>
          <RouterLink to="/avisos" aria-label="Centro de avisos" className={styles.bellBtn}>
            <Bell size={18} />
          </RouterLink>
        </header>

        <form onSubmit={handleSearchSubmit} className={styles.searchForm}>
          <Search size={17} color="#64748B" />
          <input
            value={trackingCode}
            onChange={(e) => setTrackingCode(e.target.value)}
            placeholder="Código de tu guía o ticket"
            aria-label="Código de guía o ticket"
            className={styles.searchInput}
          />
          <button type="submit" aria-label="Rastrear" className={styles.searchBtn}>
            <ScanLine size={19} />
          </button>
        </form>

        <PedidoActivo />

        <div className={styles.atajos}>
          <RouterLink to="/cali/encomienda" className={styles.atajo}>
            <b>Enviar a Cali</b>
            <small>Desde $26.000</small>
            <img src={pide_caja} alt="" />
          </RouterLink>
          <RouterLink to="/masiva" className={styles.atajo}>
            <b>Entrega masiva</b>
            <small>$4.000 por punto</small>
            <img src={pide_repartidor} alt="" />
          </RouterLink>
        </div>

        <button type="button" onClick={() => setShowB2bDrawer(true)} className={styles.bodega}>
          <span>
            <b>Bodega y despacho</b>
            <small>Desde $1.000 por unidad al mes, con acta y foto</small>
            <em>
              Cotizar <ArrowRight size={14} />
            </em>
          </span>
          <img src={pide_mano} alt="" />
        </button>

        <section
          aria-label="Niveles de logística empresarial"
          style={{
            marginTop: 14,
            padding: 16,
            borderRadius: 20,
            background: '#111317',
            color: '#F5F5F4',
            display: 'grid',
            gap: 10,
          }}
        >
          <div>
            <b style={{ fontSize: 15 }}>3 niveles para tu operación B2B</b>
            <p style={{ margin: '4px 0 0', fontSize: 12.5, color: '#B4BCC6' }}>
              Seguimiento por etapas: En preparación → En despacho → En camino → Entregado.
            </p>
          </div>
          <div style={{ display: 'grid', gap: 8 }}>
            <div style={{ padding: '10px 12px', borderRadius: 14, background: 'rgba(255,255,255,0.06)' }}>
              <b style={{ fontSize: 13, color: '#9BE061' }}>Nivel 1 · Emprendimientos</b>
              <div style={{ fontSize: 12, color: '#D3D9DF' }}>
                Autoservicio ágil + asistente IA para pedidos rápidos sin mínimos.
              </div>
            </div>
            <div style={{ padding: '10px 12px', borderRadius: 14, background: 'rgba(255,255,255,0.06)' }}>
              <b style={{ fontSize: 13, color: '#9BE061' }}>Nivel 2 · Tiendas medianas (100–400 uds/mes)</b>
              <div style={{ fontSize: 12, color: '#D3D9DF' }}>
                Panel de inventario/stock con variantes y descuento automático por despacho.
              </div>
            </div>
            <div style={{ padding: '10px 12px', borderRadius: 14, background: 'rgba(255,255,255,0.06)' }}>
              <b style={{ fontSize: 13, color: '#9BE061' }}>Nivel 3 · Empresas grandes</b>
              <div style={{ fontSize: 12, color: '#D3D9DF' }}>
                Panel completo + asesoría dedicada, garantías y condiciones premium de bodega.
              </div>
            </div>
          </div>
        </section>

        <section className={styles.portada}>
          <img
            src="/banners/banner-bodega-b2b.jpg"
            alt="Equipo de Domix alistando cajas en bodega"
          />
          <div>
            <h2>Tus cajas, en buenas manos</h2>
            <p>Recibimos, guardamos y despachamos por ti en Buenaventura y Cali.</p>
            <a
              href="https://wa.me/573157924906?text=Hola%20Domix%2C%20quiero%20guardar%20y%20despachar%20mi%20inventario"
              target="_blank"
              rel="noreferrer"
            >
              Hablar con un asesor <ArrowRight size={15} />
            </a>
          </div>
        </section>
      </div>

      {showB2bDrawer ? (
        <div
          className={styles.sheetBackdrop}
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowB2bDrawer(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="b2b-drawer-title"
            className={styles.sheetCard}
          >
            <div className={styles.sheetHero}>
              <img
                src="/banners/banner-bodega-b2b.jpg"
                alt="Bodega Domix B2B"
                className={styles.sheetHeroImg}
              />
              <div className={styles.sheetHeroScrim} aria-hidden="true" />
              <button
                type="button"
                aria-label="Cerrar cotizador B2B"
                onClick={() => setShowB2bDrawer(false)}
                className={styles.sheetClose}
              >
                <X size={18} strokeWidth={2.2} />
              </button>
              <div className={styles.sheetHeroText}>
                <span className={styles.sheetHeroBadge}>Fulfillment &amp; Bodega B2B</span>
                <h2 id="b2b-drawer-title" className={styles.sheetHeroTitle}>
                  Entrega inmediata para tu tienda
                </h2>
                <p className={styles.sheetHeroSub}>
                  Desde $1.000/ud · Despacho desde 1 unidad con acta fotográfica
                </p>
              </div>
            </div>

            <form onSubmit={handleB2bWhatsApp} className={styles.sheetBody}>
              <div>
                <div className={styles.sheetLabelRow}>
                  <span className={styles.sheetLabel}>Escala de inventario</span>
                  <span className={styles.sheetHint}>Elige un plan o ajusta unidades</span>
                </div>
                <div className={styles.presetGrid}>
                  {B2B_PRESETS.map((preset) => {
                    const selected = b2bUnits === preset.units;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setB2bUnits(preset.units)}
                        className={`${styles.presetCard} ${selected ? styles.presetCardActive : ''}`}
                      >
                        <span className={styles.presetCheck} aria-hidden="true">
                          {selected ? <Check size={12} strokeWidth={3} /> : null}
                        </span>
                        <img src={preset.img} alt="" className={styles.presetImg} />
                        <strong className={styles.presetTitle}>{preset.name}</strong>
                        <span className={styles.presetUnits}>{preset.tag}</span>
                        <span className={styles.presetPrice}>
                          {copFormatter(preset.units * 1000)}/mes
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className={styles.controlsRow}>
                <div className={styles.stepperCard}>
                  <span className={styles.sheetLabel}>Unidades exactas</span>
                  <div className={styles.stepperBox}>
                    <button
                      type="button"
                      aria-label="Restar 10 unidades"
                      onClick={() => setB2bUnits((u) => Math.max(10, u - 10))}
                      className={styles.stepBtn}
                    >
                      <Minus size={15} strokeWidth={2.3} />
                    </button>
                    <input
                      type="number"
                      min={1}
                      max={10000}
                      value={b2bUnits}
                      aria-label="Unidades estimadas a almacenar"
                      onChange={(e) => setB2bUnits(Math.max(1, Number(e.target.value) || 1))}
                      className={styles.stepInput}
                    />
                    <button
                      type="button"
                      aria-label="Sumar 10 unidades"
                      onClick={() => setB2bUnits((u) => u + 10)}
                      className={styles.stepBtn}
                    >
                      <Plus size={15} strokeWidth={2.3} />
                    </button>
                  </div>
                </div>

                <div className={styles.cityCard}>
                  <span className={styles.sheetLabel}>
                    <MapPin size={13} strokeWidth={2.1} /> Bodega destino
                  </span>
                  <div className={styles.cityPills}>
                    {(['Buenaventura', 'Cali'] as const).map((city) => (
                      <button
                        key={city}
                        type="button"
                        onClick={() => setB2bCity(city)}
                        className={`${styles.cityPill} ${b2bCity === city ? styles.cityPillActive : ''}`}
                      >
                        <Warehouse size={13} strokeWidth={2} />
                        <span>{city}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <label className={styles.productField}>
                <span className={styles.sheetLabel}>
                  <Package size={13} strokeWidth={2.1} /> Producto o categoría
                </span>
                <input
                  type="text"
                  required
                  value={b2bProduct}
                  onChange={(e) => setB2bProduct(e.target.value)}
                  placeholder="Ej. Lociones, calzado, repuestos, cosméticos"
                  className={styles.productInput}
                />
              </label>

              <div className={styles.summaryDarkCard}>
                <div className={styles.summaryDarkTop}>
                  <div>
                    <span className={styles.summaryDarkLabel}>Estimado bodegaje mensual</span>
                    <strong className={styles.summaryDarkTotal}>
                      {copFormatter(b2bQuote.costoBodegajeMes)}
                      <small> / mes</small>
                    </strong>
                  </div>
                  <span className={styles.summaryDarkTag}>
                    {b2bCity} · {b2bUnits} uds
                  </span>
                </div>
                <div className={styles.summaryDarkGrid}>
                  <div>
                    <span>Despacho por venta</span>
                    <strong>Desde $6.000 (1+ ud)</strong>
                  </div>
                  <div>
                    <span>Custodia segura</span>
                    <strong>Acta + foto obligatoria</strong>
                  </div>
                </div>
              </div>

              <div className={styles.sheetFooter}>
                <button
                  type="button"
                  onClick={() => setShowB2bDrawer(false)}
                  className={styles.sheetCancelBtn}
                >
                  Cerrar
                </button>
                <button type="submit" className={styles.sheetSubmitBtn}>
                  <span>Cotizar por WhatsApp</span>
                  <ArrowRight size={17} strokeWidth={2.3} />
                </button>
              </div>
            </form>
          </section>
        </div>
      ) : null}
      <div style={{ height: 90, flexShrink: 0 }} />
      <BarraFlotante />
    </div>
  );
}
