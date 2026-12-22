// URL pública del sitio en la nube: SITE_URL si se define a mano; si no, la que
// entrega la plataforma (Railway: RAILWAY_PUBLIC_DOMAIN · Render: RENDER_EXTERNAL_URL).
function urlPublica() {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, '');
  if (process.env.RAILWAY_PUBLIC_DOMAIN) return `https://${process.env.RAILWAY_PUBLIC_DOMAIN}`;
  if (process.env.RENDER_EXTERNAL_URL) return process.env.RENDER_EXTERNAL_URL.replace(/\/$/, '');
  return '';
}

// Orígenes del frontend (CORS y URL de retorno de Mercado Pago)
function origenesFrontend() {
  return (process.env.FRONTEND_URL || urlPublica() || 'http://localhost:5173').split(',');
}

module.exports = { urlPublica, origenesFrontend };
