import { useRef, useState } from 'react';
import Icono from './Icono';

// Zona para arrastrar o elegir un archivo. Entrega el nombre y el File (se sube al servidor, máx. 3 MB)
export default function ZonaArchivo({ etiqueta, archivo, onArchivo }) {
  const ref = useRef(null);
  const [sobre, setSobre] = useState(false);
  const [error, setError] = useState('');
  const tomar = (f) => {
    if (!f) return;
    if (!/^(application\/pdf|image\/(png|jpeg|webp))$/.test(f.type)) return setError('Solo PDF, PNG, JPG o WEBP.');
    if (f.size > 3 * 1024 * 1024) return setError('El archivo debe pesar menos de 3 MB.');
    setError('');
    onArchivo(f.name, f);
  };

  return (
    <div
      className={`dropzone ${archivo ? 'ok' : ''} ${sobre ? 'over' : ''}`}
      onDragOver={(e) => { e.preventDefault(); setSobre(true); }}
      onDragLeave={() => setSobre(false)}
      onDrop={(e) => { e.preventDefault(); setSobre(false); tomar(e.dataTransfer.files[0]); }}
    >
      <span className="dropzone-icon"><Icono nombre={archivo ? 'check' : 'subir'} tamano={20} /></span>
      <span className="dropzone-text">
        <strong>{etiqueta}</strong>
        {error ? <small className="error">{error}</small> : <small>{archivo || 'Arrastra el archivo aquí o elígelo · PDF o imagen (máx. 3 MB)'}</small>}
      </span>
      <button type="button" className="btn btn-ghost btn-sm" onClick={() => ref.current.click()}>{archivo ? 'Cambiar' : 'Elegir archivo'}</button>
      <input ref={ref} type="file" accept=".pdf,.png,.jpg,.jpeg,.webp" hidden onChange={(e) => tomar(e.target.files[0])} />
    </div>
  );
}
