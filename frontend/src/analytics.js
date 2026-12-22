// Google Analytics 4 (Semana 15). El servidor agrega la etiqueta gtag solo si
// en Render se define GA_MEASUREMENT_ID; sin ella, estas funciones no hacen nada.
// Eventos: login y sign_up (recomendados), begin_checkout y purchase (comercio electrónico).
export function evento(nombre, parametros = {}) {
  try {
    if (typeof window.gtag === 'function') window.gtag('event', nombre, parametros);
  } catch { /* analítica nunca rompe la app */ }
}

// Una vista de página por cada cambio de ruta (la app es de una sola página)
export function vistaPagina(ruta) {
  evento('page_view', { page_path: ruta, page_location: window.location.href, page_title: document.title });
}
