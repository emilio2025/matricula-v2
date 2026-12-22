const { Router } = require('express');
const bcrypt = require('bcryptjs');
const { usuarios } = require('../db');
const { verificarToken, permitir } = require('../middleware/auth');
const v = require('../utils/validar');

// Administración de cuentas: solo el rol admin
const router = Router();
router.use(verificarToken, permitir('admin'));

const publico = ({ passwordHash, ...u }) => u;

async function buscar(req, res) {
  const u = await usuarios.porId(req.params.id);
  if (!u) res.status(404).json({ error: 'Usuario no encontrado.' });
  return u;
}

// GET /api/usuarios
router.get('/', async (req, res) => {
  res.json((await usuarios.listar()).map(publico));
});

// POST /api/usuarios — crea una cuenta con cualquier rol
router.post('/', async (req, res) => {
  const { datos, error } = v.validarBody(v.esquemas.usuarioNuevo, req.body);
  if (error) return res.status(400).json({ error });
  if (await usuarios.emailUsadoPorOtro(datos.email)) return res.status(409).json({ error: 'Ya existe una cuenta con ese correo.' });
  const nuevo = {
    id: `u${Date.now()}`, nombre: datos.nombre, dni: datos.dni, email: datos.email,
    telefono: datos.telefono || '', rol: datos.rol, passwordHash: await bcrypt.hash(datos.password, 10),
  };
  await usuarios.crear(nuevo);
  res.status(201).json(publico(await usuarios.porId(nuevo.id)));
});

// PUT /api/usuarios/:id — datos y rol
router.put('/:id', async (req, res) => {
  const u = await buscar(req, res);
  if (!u) return;
  const { datos, error } = v.validarBody(v.esquemas.usuarioAdmin, req.body);
  if (error) return res.status(400).json({ error });
  if (await usuarios.emailUsadoPorOtro(datos.email, u.id)) return res.status(409).json({ error: 'Ese correo ya lo usa otra cuenta.' });
  if (u.id === req.usuario.id && datos.rol !== 'admin') {
    return res.status(400).json({ error: 'No puedes quitarte el rol de administrador a ti mismo.' });
  }
  await usuarios.actualizar(u.id, { ...datos, telefono: datos.telefono || '' });
  res.json(publico(await usuarios.porId(u.id)));
});

// PATCH /api/usuarios/:id/estado — activar o desactivar la cuenta
router.patch('/:id/estado', async (req, res) => {
  const u = await buscar(req, res);
  if (!u) return;
  const activo = req.body?.activo;
  if (typeof activo !== 'boolean') return res.status(400).json({ error: 'Indica si la cuenta queda activa.' });
  if (!activo && u.id === req.usuario.id) return res.status(400).json({ error: 'No puedes desactivar tu propia cuenta.' });
  if (!activo && u.rol === 'admin' && (await usuarios.adminsActivos()) <= 1) {
    return res.status(400).json({ error: 'Debe quedar al menos un administrador activo.' });
  }
  await usuarios.cambiarEstado(u.id, activo);
  res.json(publico(await usuarios.porId(u.id)));
});

// PUT /api/usuarios/:id/password — el administrador asigna una contraseña nueva
router.put('/:id/password', async (req, res) => {
  const u = await buscar(req, res);
  if (!u) return;
  const r = v.esquemas.password.safeParse(req.body?.nueva);
  if (!r.success) return res.status(400).json({ error: 'La contraseña debe tener entre 6 y 72 caracteres.' });
  await usuarios.actualizarPassword(u.id, await bcrypt.hash(r.data, 10));
  res.json({ ok: true });
});

module.exports = router;
