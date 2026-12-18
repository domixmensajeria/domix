import { trackServiceRequest } from '@domix/api';
import { copFormatter, cotizarAlmacenamientoB2B } from '@domix/core';
import { trackDomixEvent, trackWhatsAppClick, useDomixFeedback } from '@domix/ui';
import { useState, type FormEvent } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router';
import {
  Bell,
  Box,
  Home,
  PackageCheck,
  ReceiptText,
  ScanLine,
  Search,
  Ship,
  User,
} from 'lucide-react';
import { img_49809b3d, img_f56f6ab7 } from '@domix/assets';
import styles from './Logistica.module.css';

export function Logistica() {
  const [trackingCode, setTrackingCode] = useState('');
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

  const openAlmacenamientoModal = () => {
    const ejemplo = cotizarAlmacenamientoB2B({
      unidadesAlmacenadas: 100,
      tarifaUnidadMes: 1000,
      despachosEstimados: 15,
      tarifaDomicilioUnitario: 6000,
    });
    openModal({
      badge: 'Almacenamiento y Distribución B2B',
      title: 'Entrega inmediata para tu tienda',
      subtitle:
        'Guarda tu stock en nuestra bodega (Buenaventura o Cali) desde $1.000/unidad y despachamos cada venta desde 1 unidad con checklist fotográfico de ingreso.',
      summaryRows: [
        {
          label: 'Bodegaje ejemplo (100 uds)',
          value: `${copFormatter(ejemplo.costoBodegajeMes)} / mes`,
        },
        { label: 'Despacho por venta (1+ uds)', value: 'Desde $6.000 domicilio' },
        { label: 'Control de ingreso', value: 'Acta + registro fotográfico y TyC' },
      ],
      fields: [
        {
          name: 'producto',
          label: 'Producto o categoría',
          placeholder: 'Ej. Lociones, pocillos, ropa, repuestos',
          required: true,
        },
        {
          name: 'unidades',
          label: 'Unidades estimadas a almacenar',
          type: 'number',
          defaultValue: '100',
          required: true,
        },
        {
          name: 'ciudad',
          label: 'Bodega destino',
          type: 'select',
          defaultValue: 'Buenaventura',
          options: [
            { value: 'Buenaventura', label: 'Bodega Buenaventura (para tiendas de Cali/fuera)' },
            { value: 'Cali', label: 'Bodega Cali' },
          ],
        },
      ],
      confirmLabel: 'Cotizar por WhatsApp',
      onConfirm: (v) => {
        const uds = Math.max(1, Number(v.unidades) || 100);
        const prod = (v.producto ?? 'mercancía').trim();
        const dest = v.ciudad || 'Buenaventura';
        const q = cotizarAlmacenamientoB2B({ unidadesAlmacenadas: uds });
        const msg = `Hola Domix, quiero cotizar Almacenamiento y Distribución en ${dest} para ${uds} unidades de "${prod}" (ref estimada ${copFormatter(q.costoBodegajeMes)}/mes).`;
        const waHref = `https://wa.me/573157924906?text=${encodeURIComponent(msg)}`;
        trackWhatsAppClick({
          href: waHref,
          label: 'Cotizar Almacenamiento B2B',
          section: 'logistica',
        });
        toast('Abriendo asesor comercial por WhatsApp para finalizar tu cotización.', 'success');
        window.open(waHref, '_blank', 'noopener');
      },
    });
  };

  return (
    <div className={styles.page}>
      <header className={styles.topBar}>
        <div className={styles.brandRow}>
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

        <button type="button" onClick={openAlmacenamientoModal} className={styles.cardIce}>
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
    </div>
  );
}
