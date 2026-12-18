import { trackServiceRequest } from '@domix/api';
import { copFormatter, cotizarAlmacenamientoB2B } from '@domix/core';
import { trackDomixEvent, trackWhatsAppClick, useDomixFeedback } from '@domix/ui';
import { useState, type FormEvent } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Check,
  Home,
  MapPin,
  Minus,
  Package,
  PackageCheck,
  Plus,
  ReceiptText,
  ScanLine,
  Search,
  Ship,
  User,
  Warehouse,
  X,
} from 'lucide-react';
import { img_49809b3d, img_f56f6ab7 } from '@domix/assets';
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
  const { openModal, toast } = useDomixFeedback();

  const handleTrack = async (rawCode: string) => {
    const code = rawCode.trim().toUpperCase();
    if (!code) {
      toast('Escribe tu código de guía o ticket (ej. DMX-4821 o CAL-7K2M9Q).', 'warn');
      return;
    }
    trackDomixEvent({ eventName: 'Search', metadata: { code, section: 'logistica' } });
    await trackServiceRequest(code).catch(() => undefined);
    if (code.startsWith('CAL')) {
      toast(`Ticket ${code} localizado. Mostrando detalles de abordaje.`, 'success');
      navigate('/cali/ticket');
    } else {
      toast(`Guía ${code} localizada: en ruta por Buenaventura.`, 'success');
      navigate(`/seguimiento/${encodeURIComponent(code)}`);
    }
  };

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    void handleTrack(trackingCode);
  };

  const openScanModal = () => {
    openModal({
      badge: 'Rastreo rápido Domix',
      title: 'Ingresar o escanear guía',
      subtitle: 'Consulta entregas urbanas, encomiendas ENC o tickets Cali CAL.',
      fields: [
        {
          name: 'code',
          label: 'Código de guía / ticket',
          defaultValue: 'DMX-4821',
          required: true,
        },
      ],
      confirmLabel: 'Rastrear ahora',
      onConfirm: (v) => handleTrack(v.code ?? 'DMX-4821'),
    });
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
              <ArrowLeft size={18} strokeWidth={2} />
            </RouterLink>
            <span className={styles.avatarBadge}>DX</span>
            <div>
              <h1 className={styles.title}>Logística y Carga</h1>
              <p className={styles.subtitle}>Buenaventura ⇄ Cali · Entregas y bodega</p>
            </div>
          </div>
          <RouterLink to="/avisos" aria-label="Centro de avisos" className={styles.bellBtn}>
            <Bell size={18} strokeWidth={1.8} />
          </RouterLink>
        </header>

        <div className={styles.quickActions}>
          <button type="button" onClick={openScanModal} className={styles.actionPill}>
            <ScanLine size={16} strokeWidth={1.8} />
            <span>Rastrear guía</span>
          </button>
          <RouterLink to="/cali/encomienda" className={styles.actionPill}>
            <PackageCheck size={16} strokeWidth={1.8} />
            <span>Cotizar caja</span>
          </RouterLink>
        </div>

        <form onSubmit={handleSearchSubmit} className={styles.searchForm}>
          <Search size={16} strokeWidth={1.8} color="#64748B" />
          <input
            value={trackingCode}
            onChange={(e) => setTrackingCode(e.target.value)}
            placeholder="Buscar guía #ENC-204 o ticket #CAL-..."
            aria-label="Buscar guía o ticket"
            className={styles.searchInput}
          />
          <button type="submit" aria-label="Buscar guía" className={styles.searchBtn}>
            <Search size={15} strokeWidth={2} />
          </button>
        </form>

        <div className={styles.sectionHead}>
          <h2 className={styles.sectionTitle}>Servicios de lanzamiento</h2>
          <span className={styles.sectionHint}>2 líneas activas</span>
        </div>

        <div className={styles.cards}>
          <RouterLink to="/cali/encomienda" className={styles.cardWarm}>
            <div className={styles.cardContent}>
              <span className={styles.statusPill}>En ruta · Corredor Cali</span>
              <h3 className={styles.cardTitle}>Envíos a Cali</h3>
              <p className={styles.cardPrice}>Desde $26.000 · Cajas, medidas y peso</p>
              <div className={styles.routeLine} aria-hidden="true">
                <span className={styles.dotDark} />
                <span className={styles.lineFill} />
                <span className={styles.dotRing} />
                <span className={styles.lineSoft} />
              </div>
              <div className={styles.cardMeta}>
                <div>
                  <span>Origen</span>
                  <strong>Buenaventura</strong>
                </div>
                <div>
                  <span>Destino</span>
                  <strong>Cali / B/tura</strong>
                </div>
              </div>
            </div>
            <img
              src={img_49809b3d}
              alt="Caja de encomienda Cali"
              decoding="async"
              className={styles.cardBoxImg}
            />
          </RouterLink>

          <button type="button" onClick={() => setShowB2bDrawer(true)} className={styles.cardIce}>
            <div className={styles.cardContent}>
              <span className={styles.statusPill}>Bodega B2B</span>
              <h3 className={styles.cardTitle}>Almacenamiento y Distribución</h3>
              <p className={styles.cardPrice}>Desde $1.000/ud · Despacho desde 1 unidad</p>
              <div className={styles.routeLine} aria-hidden="true">
                <span className={styles.dotDark} />
                <span className={styles.lineFill} />
                <span className={styles.dotRing} />
                <span className={styles.lineSoft} />
              </div>
              <div className={styles.cardMeta}>
                <div>
                  <span>Custodia</span>
                  <strong>Acta + Foto</strong>
                </div>
                <div>
                  <span>Cotización</span>
                  <strong>WhatsApp directo</strong>
                </div>
              </div>
            </div>
            <img
              src={img_f56f6ab7}
              alt="Estiba de inventario B2B"
              decoding="async"
              className={styles.cardBoxImg}
            />
          </button>
        </div>
      </div>

      <nav aria-label="Navegación principal" className={styles.navBar}>
        <RouterLink to="/" className={styles.navItem}>
          <Home size={17} strokeWidth={1.8} />
          <span>Inicio</span>
        </RouterLink>
        <RouterLink to="/logistica" className={styles.navItemActive}>
          <Ship size={17} strokeWidth={1.8} />
          <span>Logística</span>
        </RouterLink>
        <RouterLink to="/pedidos" className={styles.navItem}>
          <ReceiptText size={17} strokeWidth={1.8} />
          <span>Pedidos</span>
        </RouterLink>
        <RouterLink to="/cuenta" className={styles.navItem}>
          <User size={17} strokeWidth={1.8} />
          <span>Cuenta</span>
        </RouterLink>
      </nav>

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
    </div>
  );
}
