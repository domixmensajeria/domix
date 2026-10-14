export default function robots() {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/seguimiento/'],
    },
    sitemap: 'https://domixmensajeria.com/sitemap.xml',
  };
}
