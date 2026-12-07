import './globals.css';
import { ICONOS } from '../lib/iconos';
import RegistrarSW from '../components/RegistrarSW';
import InstalarApp from '../components/InstalarApp';
import { AppModeProvider } from '../context/AppModeProvider';
import { ThemeProvider } from '../context/ThemeProvider';
import { IdiomaProvider } from '../context/IdiomaProvider';
import { ClientSessionProvider } from '../context/ClientSessionProvider';
import PhoneFrame from '../components/PhoneFrame';
import Splash from '../components/Splash';
import Medicion from '../components/Medicion';
import AppShell from '../components/AppShell';

const FUENTES = 'https://fonts.googleapis.com/css2?family=Manrope:wght@500..800&family=IBM+Plex+Mono:wght@600;700&display=swap';
const ICONOS_URL =
  'https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@24,400,0,0'
  + `&icon_names=${ICONOS}`
  + '&display=block';

const TEMA_INICIAL = `(function(){try{
  var t=localStorage.getItem('domix_theme');
  if(t!=='light'&&t!=='dark'){t='light';}
  document.documentElement.setAttribute('data-theme',t);
}catch(e){document.documentElement.setAttribute('data-theme','light');}})();`;

export const metadata = {
  metadataBase: new URL('https://domixmensajeria.com'),
  title: {
    default: 'Domix — Mensajería, Domicilios y Taxi en Buenaventura',
    template: '%s · Domix',
  },
  description: 'Llegamos rápido, llegamos por ti. Mensajería, autorizaciones médicas, encomiendas, domicilios, mandados y taxi en Buenaventura y Cali. Tarifas fijas desde $6.000.',
  keywords: [
    'mensajería Buenaventura',
    'domicilios Buenaventura',
    'encomiendas Buenaventura',
    'mandados Buenaventura',
    'taxi Buenaventura',
    'viajes Buenaventura Cali',
    'placa blanca Cali',
    'autorizaciones médicas Buenaventura',
    'logística Buenaventura',
  ],
  authors: [{ name: 'Domix Mensajería & Logística' }],
  creator: 'Domix',
  publisher: 'Domix Mensajería S.A.S.',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: 'Domix · Mensajería, Domicilios & Logística en Buenaventura',
    description: 'Tú lo necesitas, nosotros lo llevamos. Servicio rápido, seguro y confiable en Buenaventura y alrededores. Precios desde $6.000 COP.',
    url: 'https://domixmensajeria.com',
    siteName: 'Domix Mensajería & Logística',
    locale: 'es_CO',
    type: 'website',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Domix Mensajería & Logística — Buenaventura',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Domix · Mensajería & Logística en Buenaventura',
    description: 'Enviamos confianza, entregamos soluciones. Mensajería, trámites, domicilios y viajes Buenaventura ⇄ Cali desde $6.000.',
    images: ['/og-image.jpg'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  manifest: '/manifest.json',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '48x48' },
      { url: '/icons/favicon-64.png', sizes: '64x64', type: 'image/png' },
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: '/icons/apple-touch-icon.png',
  },
  appleWebApp: {
    capable: true,
    title: 'Domix',
    statusBarStyle: 'black-translucent',
  },
};

export const viewport = {
  themeColor: '#0a0a0a',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

const SCHEMA_LOCAL_BUSINESS = {
  '@context': 'https://schema.org',
  '@type': 'DeliveryService',
  name: 'Domix Mensajería & Logística',
  alternateName: 'Domix',
  image: 'https://domixmensajeria.com/og-image.jpg',
  logo: 'https://domixmensajeria.com/assets/domix-logo-dark.webp',
  url: 'https://domixmensajeria.com',
  telephone: '+573157924906',
  priceRange: 'Desde $6.000 COP',
  address: {
    '@type': 'PostalAddress',
    addressLocality: 'Buenaventura',
    addressRegion: 'Valle del Cauca',
    addressCountry: 'CO',
  },
  geo: {
    '@type': 'GeoCoordinates',
    latitude: 3.8833,
    longitude: -77.0333,
  },
  areaServed: [
    { '@type': 'City', name: 'Buenaventura' },
    { '@type': 'City', name: 'Cali' },
  ],
  openingHoursSpecification: [
    {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
      opens: '06:00',
      closes: '22:00',
    },
  ],
  description: 'Servicio de mensajería urbana, encomiendas locales, domicilios, autorizaciones médicas y transporte por puesto Buenaventura - Cali.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="es-CO" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: TEMA_INICIAL }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(SCHEMA_LOCAL_BUSINESS) }}
        />
        {process.env.NEXT_PUBLIC_SUPABASE_URL && (
          <link rel="preconnect" href={process.env.NEXT_PUBLIC_SUPABASE_URL} crossOrigin="anonymous" />
        )}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href={FUENTES} rel="stylesheet" />
        <link href={ICONOS_URL} rel="stylesheet" />
        <link rel="preload" href="/vendor/leaflet/leaflet.css" as="style" />
        <link rel="preload" href="/vendor/leaflet/leaflet.js" as="script" />
      </head>
      <body>
        <RegistrarSW />
        <Medicion />
        <ThemeProvider>
          <IdiomaProvider>
            <AppModeProvider>
              <PhoneFrame>
                <div className="dx-shell">
                  <ClientSessionProvider>
                    <AppShell>{children}</AppShell>
                  </ClientSessionProvider>
                  <Splash />
                  <InstalarApp />
                </div>
              </PhoneFrame>
            </AppModeProvider>
          </IdiomaProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
