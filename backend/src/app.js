const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
require('./utils/erroresAsync');

const app = express();
const ORIGENES = require('./utils/urlPublica').origenesFrontend();
app.set('trust proxy', 1); // en la nube (Railway/Render) la app está detrás de un proxy HTTPS

// Política de seguridad del contenido: solo lo propio, Google Fonts, Google Analytics,
// fotos externas (https) y la redirección al checkout de Mercado Pago.
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", 'https://www.googletagmanager.com'],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
      imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
      frameSrc: ["'self'", 'blob:'],
      objectSrc: ["'self'", 'blob:'],
      connectSrc: ["'self'", 'https://*.google-analytics.com', 'https://*.analytics.google.com', 'https://www.googletagmanager.com'],
      formAction: ["'self'", 'https://*.mercadopago.com', 'https://*.mercadopago.com.pe'],
      frameAncestors: ["'self'"],
      // En local (http://localhost) no se fuerza https
      upgradeInsecureRequests: process.env.NODE_ENV === 'production' ? [] : null,
    },
  },
}));
app.use(cors({ origin: ORIGENES }));
// Cuerpo JSON pequeño para todo, salvo la subida de archivos (base64, hasta 3 MB de archivo)
const jsonChico = express.json({ limit: '50kb' });
const jsonArchivo = express.json({ limit: '5mb' });
app.use((req, res, next) => (/\/archivos$/.test(req.path) ? jsonArchivo : jsonChico)(req, res, next));

app.get('/api/salud', (req, res) => res.json({ ok: true, version: '2.0.0' }));
app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api', require('./routes/catalogo.routes'));
app.use('/api/secciones', require('./routes/secciones.routes'));
app.use('/api/solicitudes', require('./routes/solicitudes.routes'));
app.use('/api/pagos', require('./routes/pagos.routes'));
app.use('/api/usuarios', require('./routes/usuarios.routes'));

app.use('/api', (req, res) => res.status(404).json({ error: 'Ruta no encontrada.' }));

// Frontend compilado, SEO (robots.txt, sitemap.xml) y GA4 en la misma URL
require('./web').montar(app);

// Errores no controlados: mensaje genérico al cliente, detalle solo en la consola
app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'El cuerpo de la petición no es JSON válido.' });
  console.error('[error]', err);
  res.status(500).json({ error: 'Ocurrió un error interno. Intenta más tarde.' });
});

module.exports = app;
