import { CATALOGO } from '../lib/catalogo';

export default function sitemap() {
  const baseUrl = 'https://domixmensajeria.com';
  const now = new Date();

  const mainRoutes = [
    { url: baseUrl, lastModified: now, changeFrequency: 'daily', priority: 1.0 },
    { url: `${baseUrl}/servicios`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${baseUrl}/cali`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    { url: `${baseUrl}/pedir`, lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${baseUrl}/pedidos`, lastModified: now, changeFrequency: 'always', priority: 0.7 },
    { url: `${baseUrl}/cuenta`, lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${baseUrl}/terminos`, lastModified: now, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${baseUrl}/privacidad`, lastModified: now, changeFrequency: 'yearly', priority: 0.3 },
  ];

  const servicioRoutes = CATALOGO.map((s) => ({
    url: `${baseUrl}/servicios/${s.id}`,
    lastModified: now,
    changeFrequency: 'weekly',
    priority: 0.85,
  }));

  return [...mainRoutes, ...servicioRoutes];
}
