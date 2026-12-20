import { Link as RouterLink } from 'react-router';

/** Estado vacío honesto para secciones del panel sin datos reales todavía. */
export function PanelVacio({ titulo, detalle }: { titulo: string; detalle: string }) {
  return (
    <main
      style={{
        minHeight: '100dvh',
        display: 'grid',
        placeItems: 'center',
        background: '#0B0B0C',
        color: '#F5F5F4',
        fontFamily: "Manrope, 'Segoe UI', system-ui, sans-serif",
        padding: 24,
      }}
    >
      <div style={{ textAlign: 'center', maxWidth: 420 }}>
        <h1 style={{ margin: '0 0 8px', fontSize: 24 }}>{titulo}</h1>
        <p style={{ margin: '0 0 20px', color: '#A3A3A6' }}>{detalle}</p>
        <RouterLink to="/" style={{ fontWeight: 700, color: '#A9D67E' }}>
          Volver al inicio del panel
        </RouterLink>
      </div>
    </main>
  );
}
