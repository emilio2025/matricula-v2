import { useEffect, useRef, useState } from 'react';
import { apiArchivo } from '../api';
import Icono from './Icono';

// Vista previa de un documento adjunto (PDF o imagen) en una ventana modal.
// El archivo se pide con el token de sesión, así solo lo ven el apoderado dueño y el personal.
export default function VistaDocumento({ solicitud, nombre, onCerrar }) {
  const [estado, setEstado] = useState({ cargando: true });
  const cerrar = useRef(onCerrar);
  cerrar.current = onCerrar;

  useEffect(() => {
    let url = null;
    let vivo = true;
    apiArchivo(`/solicitudes/${encodeURIComponent(solicitud.id)}/archivos/${encodeURIComponent(nombre)}`)
      .then((blob) => {
        url = URL.createObjectURL(blob);
        if (vivo) setEstado({ url, tipo: blob.type });
      })
      .catch((e) => vivo && setEstado({ demo: e.status === 404, error: e.message }));
    const esc = (e) => e.key === 'Escape' && cerrar.current();
    window.addEventListener('keydown', esc);
    return () => { vivo = false; if (url) URL.revokeObjectURL(url); window.removeEventListener('keydown', esc); };
  }, [solicitud.id, nombre]);

  return (
    <div className="modal-backdrop" onClick={onCerrar} role="presentation">
      <div className="modal modal-doc" role="dialog" aria-modal="true" aria-label={`Vista previa: ${nombre}`} onClick={(e) => e.stopPropagation()}>
        <div className="modal-doc-head">
          <span className="h-icon"><Icono nombre="documento" tamano={18} /> <strong>{nombre}</strong></span>
          <span className="modal-doc-acciones">
            {estado.url && <a className="btn btn-ghost btn-sm" href={estado.url} target="_blank" rel="noreferrer">Abrir en otra pestaña</a>}
            <button className="icon-btn-light" onClick={onCerrar} aria-label="Cerrar vista previa"><Icono nombre="cerrar" tamano={16} /></button>
          </span>
        </div>

        <div className="modal-doc-body">
          {estado.cargando && <p className="muted">Cargando documento…</p>}
          {estado.url && estado.tipo === 'application/pdf' && <iframe title={nombre} src={estado.url} />}
          {estado.url && estado.tipo.startsWith('image/') && <img src={estado.url} alt={nombre} />}
          {estado.demo && (
            <div className="doc-muestra">
              <span className="doc-muestra-sello">Documento de demostración</span>
              <h4>{nombre}</h4>
              <dl className="resumen">
                <div><dt>Solicitud</dt><dd>{solicitud.id}</dd></div>
                <div><dt>Alumno</dt><dd>{solicitud.alumno.nombres} {solicitud.alumno.apellidos}</dd></div>
                <div><dt>DNI</dt><dd>{solicitud.alumno.dni}</dd></div>
              </dl>
              <p className="muted small">Esta solicitud es un dato de prueba y no tiene un archivo real cargado. En las solicitudes nuevas se muestra aquí el PDF o la imagen que subió el apoderado.</p>
            </div>
          )}
          {estado.error && !estado.demo && <div className="alert alert-error">{estado.error}</div>}
        </div>
      </div>
    </div>
  );
}
