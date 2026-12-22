// =====================================================================
// Publicación en la nube (proyecto final): el mismo servidor Express entrega
// el frontend ya compilado (frontend/dist), así todo queda en una sola URL.
// - Completa __SITE_URL__ en las etiquetas SEO (canonical, Open Graph, JSON-LD).
// - Agrega Google Analytics 4 solo si existe GA_MEASUREMENT_ID.
// - Genera robots.txt y sitemap.xml con la URL pública.
// =====================================================================
const fs = require('fs');
const path = require('path');
const express = require('express');

const DIST = path.join(__dirname, '..', '..', 'frontend', 'dist');
const PUBLICAS = ['/', '/oferta', '/requisitos', '/vacantes', '/preguntas'];

function urlSitio(req) {
  const env = (process.env.SITE_URL || process.env.RENDER_EXTERNAL_URL || '').replace(/\/$/, '');
  return env || `${req.protocol}://${req.get('host')}`;
}

function etiquetaGA() {
  const id = process.env.GA_MEASUREMENT_ID;
  if (!id || !/^G-[A-Z0-9]+$/.test(id)) return '';
  return `<script async src="https://www.googletagmanager.com/gtag/js?id=${id}"></script>
    <script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${id}',{send_page_view:false});</script>`;
}

function montar(app) {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) {
    console.log('Frontend sin compilar (frontend/dist): solo se sirve la API.');
    return;
  }
  const plantilla = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
  const pagina = (req) => plantilla.replace(/__SITE_URL__/g, urlSitio(req)).replace('<!--GA4-->', etiquetaGA());

  app.get('/robots.txt', (req, res) => {
    res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /panel\nDisallow: /api/\n\nSitemap: ${urlSitio(req)}/sitemap.xml\n`);
  });
  app.get('/sitemap.xml', (req, res) => {
    const base = urlSitio(req);
    const urls = PUBLICAS.map((p) => `  <url><loc>${base}${p === '/' ? '/' : p}</loc></url>`).join('\n');
    res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
  });

  // Archivos con hash (JS, CSS, imágenes): caché larga
  app.use(express.static(DIST, { index: false, maxAge: '7d' }));
  // Cualquier otra ruta que no sea de la API: la app de React (rutas del navegador)
  app.get(/^\/(?!api\/).*/, (req, res) => res.type('html').set('Cache-Control', 'no-cache').send(pagina(req)));
}

module.exports = { montar };
