import { ArrowLeft, ShieldCheck, FileText } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router';
import { appUrl } from '@domix/core/links';

export function Legal() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const esPrivacidad = pathname.includes('privacidad');

  return (
    <div
      style={{
        minHeight: '100dvh',
        background: '#FAF8F4',
        color: '#0E2238',
        padding: '20px 18px 40px',
        boxSizing: 'border-box',
        fontFamily: "Manrope, 'Segoe UI', system-ui, sans-serif",
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
        <button
          type="button"
          onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}
          aria-label="Volver"
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            border: '1px solid rgba(14,34,56,.12)',
            background: '#FFFFFF',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            color: '#0E2238',
          }}
        >
          <ArrowLeft size={18} strokeWidth={1.8} />
        </button>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {esPrivacidad ? (
            <ShieldCheck size={20} color="#6E8F52" />
          ) : (
            <FileText size={20} color="#0E2238" />
          )}
          <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700, letterSpacing: '-0.02em' }}>
            {esPrivacidad ? 'Política de Privacidad' : 'Términos y Condiciones'}
          </h1>
        </div>
      </div>

      <div
        style={{
          background: '#FFFFFF',
          borderRadius: 24,
          padding: 20,
          border: '1px solid rgba(14,34,56,.08)',
          display: 'grid',
          gap: 14,
          fontSize: 14,
          lineHeight: 1.6,
          color: '#34475B',
        }}
      >
        <p style={{ margin: 0, fontWeight: 700, color: '#0E2238' }}>
          Domix Mensajería &amp; Logística S.A.S. · Buenaventura y Cali, Valle del Cauca
        </p>

        {esPrivacidad ? (
          <>
            <p style={{ margin: 0 }}>
              Tratamos tus datos de contacto (nombre, celular, direcciones de recogida y entrega, y
              correo electrónico) conforme a la Ley 1581 de 2012 exclusivamente para prestar
              servicios de domicilios, mandados, viajes Buenaventura ⇄ Cali, almacenamiento y
              distribución B2B.
            </p>
            <p style={{ margin: 0 }}>
              Los pagos electrónicos se procesan directamente en la pasarela certificada Wompi sin
              almacenar números completos ni CVV de tarjetas en nuestros servidores.
            </p>
            <p style={{ margin: 0 }}>
              Enviamos notificaciones operativas de PIN, estado en ruta y comprobantes por WhatsApp
              Cloud API, SMS (Inalambría) o correo electrónico (Resend). Puedes ejercer derechos de
              consulta, corrección o supresión escribiendo a{' '}
              <a
                href="mailto:domixmensajeriasas@gmail.com"
                style={{ color: '#0E2238', fontWeight: 600 }}
              >
                domixmensajeriasas@gmail.com
              </a>
              .
            </p>
          </>
        ) : (
          <>
            <p style={{ margin: 0 }}>
              <strong>1. Pago previo obligatorio:</strong> Todos los servicios locales, mandados
              (tarifa base con 15 min incluidos + distancia + minutos adicionales), viajes a Cali y
              distribución masiva requieren pago previo mediante Saldo Domix o pasarela Wompi
              (Nequi, PSE, Bancolombia, Daviplata o tarjeta).
            </p>
            <p style={{ margin: 0 }}>
              <strong>2. Autonomía operativa e independencia:</strong> Los repartidores y
              transportadores placa blanca vinculados operan de forma independiente con sus propios
              vehículos y seguros obligatorios al día.
            </p>
            <p style={{ margin: 0 }}>
              <strong>3. Custodia y Almacenamiento B2B:</strong> Todo ingreso de mercancía a bodega
              Domix se registra con acta física, conteo y evidencia fotográfica obligatoria desde la
              recepción hasta el despacho unitario.
            </p>
            <p style={{ margin: 0 }}>
              <strong>4. Cancelaciones:</strong> Las reservas de viaje Buenaventura ⇄ Cali se
              gestionan desde tu tiquete digital o soporte oficial al{' '}
              <a href="https://wa.me/573157924906" style={{ color: '#0E2238', fontWeight: 600 }}>
                WhatsApp +57 315 792 4906
              </a>
              .
            </p>
          </>
        )}

        <div style={{ display: 'flex', gap: 10, paddingTop: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => navigate(esPrivacidad ? '/terminos' : '/privacidad')}
            style={{
              padding: '10px 16px',
              borderRadius: 18,
              border: '1px solid rgba(14,34,56,.14)',
              background: '#F7F5F1',
              color: '#0E2238',
              fontWeight: 600,
              fontSize: 13,
              cursor: 'pointer',
            }}
          >
            {esPrivacidad ? 'Ver Términos y Condiciones' : 'Ver Política de Privacidad'}
          </button>
          <a
            href={appUrl('negocios', '/')}
            style={{
              padding: '10px 16px',
              borderRadius: 18,
              background: '#0E2238',
              color: '#FFFFFF',
              fontWeight: 600,
              fontSize: 13,
              textDecoration: 'none',
            }}
          >
            Ir a Domix Negocios
          </a>
        </div>
      </div>
    </div>
  );
}
