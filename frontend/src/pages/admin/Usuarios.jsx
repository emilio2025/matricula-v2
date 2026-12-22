import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { useUI } from '../../context/UIContext';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';
import Loader from '../../components/Loader';
import Icono from '../../components/Icono';

export const ROLES = {
  admin: { texto: 'Administrador', color: 'red', descripcion: 'Gestiona las cuentas y los roles del sistema.' },
  director: { texto: 'Dirección', color: 'blue', descripcion: 'Dashboard, costos, fechas del proceso y nóminas.' },
  secretaria: { texto: 'Secretaría', color: 'amber', descripcion: 'Revisa, aprueba u observa solicitudes y gestiona vacantes.' },
  apoderado: { texto: 'Apoderado / Alumno', color: 'green', descripcion: 'Registra solicitudes de matrícula y paga en línea.' },
};

const vacio = { nombre: '', dni: '', email: '', telefono: '', rol: 'secretaria', password: '' };

function FormUsuario({ inicial, esPropio, onCerrar, onGuardado }) {
  const editando = !!inicial;
  const [f, setF] = useState(editando ? { ...inicial, password: '' } : vacio);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  useEffect(() => {
    const h = (e) => e.key === 'Escape' && onCerrar();
    document.addEventListener('keydown', h);
    return () => document.removeEventListener('keydown', h);
  }, [onCerrar]);

  const enviar = async (e) => {
    e.preventDefault();
    setError('');
    setEnviando(true);
    try {
      const body = { nombre: f.nombre, dni: f.dni, email: f.email, telefono: f.telefono || '', rol: f.rol };
      const u = editando
        ? await api(`/usuarios/${inicial.id}`, { method: 'PUT', body })
        : await api('/usuarios', { method: 'POST', body: { ...body, password: f.password } });
      onGuardado(u, editando);
    } catch (err) {
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="modal-backdrop" onMouseDown={onCerrar}>
      <form className="modal modal-form" role="dialog" aria-modal="true" aria-labelledby="titulo-usuario" onMouseDown={(e) => e.stopPropagation()} onSubmit={enviar} noValidate>
        <h3 id="titulo-usuario" className="h-icon"><Icono nombre="usuario" /> {editando ? 'Editar usuario' : 'Nuevo usuario'}</h3>
        <label className="field"><span>Nombres y apellidos</span><input value={f.nombre} onChange={set('nombre')} maxLength={80} required autoFocus /></label>
        <div className="grid-2">
          <label className="field"><span>DNI</span><input value={f.dni} onChange={(e) => setF({ ...f, dni: e.target.value.replace(/\D/g, '').slice(0, 8) })} inputMode="numeric" required /></label>
          <label className="field"><span>Celular (opcional)</span><input value={f.telefono} onChange={(e) => setF({ ...f, telefono: e.target.value.replace(/\D/g, '').slice(0, 9) })} inputMode="numeric" placeholder="9XXXXXXXX" /></label>
        </div>
        <label className="field"><span>Correo</span><input type="email" value={f.email} onChange={set('email')} maxLength={120} required /></label>
        <label className="field"><span>Rol</span>
          <select value={f.rol} onChange={set('rol')} disabled={esPropio}>
            {Object.entries(ROLES).map(([k, r]) => <option key={k} value={k}>{r.texto}</option>)}
          </select>
          <small className="muted">{esPropio ? 'No puedes cambiar tu propio rol.' : ROLES[f.rol].descripcion}</small>
        </label>
        {!editando && (
          <label className="field"><span>Contraseña inicial</span><input type="text" value={f.password} onChange={set('password')} minLength={6} maxLength={72} required autoComplete="new-password" placeholder="Mínimo 6 caracteres" /></label>
        )}
        {error && <p className="form-error" role="alert"><Icono nombre="alerta" tamano={16} /> {error}</p>}
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onCerrar}>Cancelar</button>
          <button className="btn btn-primary" disabled={enviando}>{enviando ? 'Guardando…' : editando ? 'Guardar cambios' : 'Crear usuario'}</button>
        </div>
      </form>
    </div>
  );
}

function FormPassword({ usuario, onCerrar, onListo }) {
  const [nueva, setNueva] = useState('');
  const [error, setError] = useState('');
  const enviar = async (e) => {
    e.preventDefault();
    try {
      await api(`/usuarios/${usuario.id}/password`, { method: 'PUT', body: { nueva } });
      onListo();
    } catch (err) { setError(err.message); }
  };
  return (
    <div className="modal-backdrop" onMouseDown={onCerrar}>
      <form className="modal" role="dialog" aria-modal="true" onMouseDown={(e) => e.stopPropagation()} onSubmit={enviar} noValidate>
        <h3 className="h-icon"><Icono nombre="escudo" /> Nueva contraseña</h3>
        <p className="muted">Para {usuario.nombre} ({usuario.email}). Comunícasela por un medio seguro.</p>
        <label className="field"><span>Contraseña</span><input type="text" value={nueva} onChange={(e) => setNueva(e.target.value)} minLength={6} maxLength={72} autoFocus autoComplete="new-password" /></label>
        {error && <p className="form-error" role="alert"><Icono nombre="alerta" tamano={16} /> {error}</p>}
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onCerrar}>Cancelar</button>
          <button className="btn btn-primary">Asignar contraseña</button>
        </div>
      </form>
    </div>
  );
}

export default function Usuarios() {
  const { usuario: yo } = useAuth();
  const { toast, confirmar } = useUI();
  const [lista, setLista] = useState(null);
  const [rol, setRol] = useState('todos');
  const [busqueda, setBusqueda] = useState('');
  const [editar, setEditar] = useState(undefined); // undefined: cerrado · null: nuevo · objeto: editar
  const [clave, setClave] = useState(null);

  const cargar = useCallback(() => api('/usuarios').then(setLista).catch((e) => { toast(e.message, 'error'); setLista([]); }), [toast]);
  useEffect(() => { document.title = 'Usuarios y roles | I.E. Los Andes'; cargar(); }, [cargar]);

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return (lista || []).filter((u) => (rol === 'todos' || u.rol === rol) && (!q || `${u.nombre} ${u.email} ${u.dni}`.toLowerCase().includes(q)));
  }, [lista, rol, busqueda]);

  if (!lista) return <Loader />;

  const reemplazar = (u) => setLista((p) => (p.some((x) => x.id === u.id) ? p.map((x) => (x.id === u.id ? u : x)) : [u, ...p]));

  const alternar = async (u) => {
    const ok = await confirmar({
      titulo: u.activo ? `¿Desactivar a ${u.nombre}?` : `¿Activar a ${u.nombre}?`,
      mensaje: u.activo ? 'No podrá iniciar sesión hasta que vuelvas a activar su cuenta. Sus solicitudes se conservan.' : 'Podrá iniciar sesión otra vez con su contraseña.',
      confirmar: u.activo ? 'Desactivar' : 'Activar',
      peligro: u.activo,
    });
    if (!ok) return;
    try {
      reemplazar(await api(`/usuarios/${u.id}/estado`, { method: 'PATCH', body: { activo: !u.activo } }));
      toast(u.activo ? 'Cuenta desactivada.' : 'Cuenta activada.');
    } catch (e) { toast(e.message, 'error'); }
  };

  const conteo = (r) => lista.filter((u) => u.rol === r).length;

  return (
    <>
      <PageHeader titulo="Usuarios y roles" subtitulo="Crea cuentas para el personal, asigna su rol y controla quién puede ingresar.">
        <button className="btn btn-primary" onClick={() => setEditar(null)}><Icono nombre="mas" tamano={18} /> Nuevo usuario</button>
      </PageHeader>

      <div className="estado-tabs" role="tablist">
        <button role="tab" aria-selected={rol === 'todos'} className={rol === 'todos' ? 'active' : ''} onClick={() => setRol('todos')}>
          <span>Todos</span><strong>{lista.length}</strong>
        </button>
        {Object.entries(ROLES).map(([k, r]) => (
          <button key={k} role="tab" aria-selected={rol === k} className={`${rol === k ? 'active' : ''} t-${r.color}`} onClick={() => setRol(k)}>
            <span>{r.texto}</span><strong>{conteo(k)}</strong>
          </button>
        ))}
      </div>

      <div className="card">
        <div className="toolbar">
          <div className="search">
            <Icono nombre="buscar" tamano={18} />
            <input type="search" placeholder="Buscar por nombre, correo o DNI" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} aria-label="Buscar usuarios" />
          </div>
        </div>
        <DataTable
          filas={filtrados}
          vacio="No hay usuarios con esos filtros."
          columnas={[
            { key: 'nombre', titulo: 'Usuario', render: (u) => (
              <span className="cell-person">
                <span className="avatar">{u.nombre.split(' ').map((p) => p[0]).slice(0, 2).join('')}</span>
                <span>{u.nombre}{u.id === yo.id && <span className="badge badge-gray tu">Tú</span>}<small className="muted block">{u.email}</small></span>
              </span>
            ) },
            { key: 'dni', titulo: 'DNI' },
            { key: 'rol', titulo: 'Rol', valor: (u) => ROLES[u.rol]?.texto, render: (u) => <span className={`badge badge-${ROLES[u.rol]?.color || 'gray'}`}>{ROLES[u.rol]?.texto || u.rol}</span> },
            { key: 'activo', titulo: 'Estado', valor: (u) => (u.activo ? 1 : 0), render: (u) => <span className={`badge ${u.activo ? 'badge-green' : 'badge-gray'}`}>{u.activo ? 'Activo' : 'Desactivado'}</span> },
            { key: 'acciones', titulo: '', ordenable: false, className: 'col-acciones', render: (u) => (
              <span className="acciones-usuario">
                <button className="btn btn-ghost btn-sm" onClick={() => setEditar(u)}>Editar</button>
                <button className="btn btn-ghost btn-sm" onClick={() => setClave(u)}>Contraseña</button>
                {u.id !== yo.id && <button className={`btn btn-sm ${u.activo ? 'btn-danger-ghost' : 'btn-ghost'}`} onClick={() => alternar(u)}>{u.activo ? 'Desactivar' : 'Activar'}</button>}
              </span>
            ) },
          ]}
        />
      </div>

      <section className="card mt">
        <h3 className="h-icon"><Icono nombre="escudo" /> Permisos de cada rol</h3>
        <div className="roles-grid">
          {Object.entries(ROLES).map(([k, r]) => (
            <div key={k} className="rol-item">
              <span className={`badge badge-${r.color}`}>{r.texto}</span>
              <p className="muted small">{r.descripcion}</p>
            </div>
          ))}
        </div>
      </section>

      {editar !== undefined && (
        <FormUsuario
          inicial={editar}
          esPropio={editar?.id === yo.id}
          onCerrar={() => setEditar(undefined)}
          onGuardado={(u, editado) => { reemplazar(u); setEditar(undefined); toast(editado ? 'Usuario actualizado.' : `Cuenta creada para ${u.nombre}.`); }}
        />
      )}
      {clave && <FormPassword usuario={clave} onCerrar={() => setClave(null)} onListo={() => { setClave(null); toast('Contraseña asignada.'); }} />}
    </>
  );
}
