const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bcrypt = require('bcryptjs');
const session = require('express-session');

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));
app.use(session({
  secret: 'turnos-salud-secret-2025',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 24 * 60 * 60 * 1000 }
}));

const db = new sqlite3.Database('./turnos.db', (err) => {
  if (err) console.error('Error al conectar DB:', err);
  else console.log('✓ Base de datos conectada');
});

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS usuarios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    cedula TEXT UNIQUE NOT NULL,
    nombre TEXT NOT NULL,
    email TEXT,
    telefono TEXT,
    password TEXT NOT NULL,
    rol TEXT DEFAULT 'paciente',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS turnos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    usuario_id INTEGER NOT NULL,
    especialidad TEXT NOT NULL,
    fecha DATE NOT NULL,
    hora TEXT NOT NULL,
    estado TEXT DEFAULT 'pendiente',
    observaciones TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
  )`);

  const adminPassword = bcrypt.hashSync('admin123', 10);
  db.run(`INSERT OR IGNORE INTO usuarios (cedula, nombre, email, rol, password) 
          VALUES ('0000000000', 'Administrador', 'admin@salud.com', 'admin', ?)`, 
          [adminPassword]);
});

const requireAuth = (req, res, next) => {
  if (!req.session.userId) return res.status(401).json({ error: 'No autorizado' });
  next();
};

const requireAdmin = (req, res, next) => {
  if (!req.session.userId || req.session.userRole !== 'admin') {
    return res.status(403).json({ error: 'Acceso denegado' });
  }
  next();
};

app.post('/api/register', async (req, res) => {
  const { cedula, nombre, email, telefono, password } = req.body;
  if (!cedula || !nombre || !password) {
    return res.status(400).json({ error: 'Datos incompletos' });
  }
  const hashedPassword = bcrypt.hashSync(password, 10);
  db.run(
    `INSERT INTO usuarios (cedula, nombre, email, telefono, password) VALUES (?, ?, ?, ?, ?)`,
    [cedula, nombre, email, telefono, hashedPassword],
    function(err) {
      if (err) {
        if (err.message.includes('UNIQUE')) {
          return res.status(400).json({ error: 'La cédula ya está registrada' });
        }
        return res.status(500).json({ error: 'Error al registrar usuario' });
      }
      res.json({ success: true, message: 'Usuario registrado exitosamente' });
    }
  );
});

app.post('/api/login', (req, res) => {
  const { cedula, password } = req.body;
  db.get('SELECT * FROM usuarios WHERE cedula = ?', [cedula], (err, user) => {
    if (err) return res.status(500).json({ error: 'Error del servidor' });
    if (!user) return res.status(401).json({ error: 'Credenciales inválidas' });
    if (bcrypt.compareSync(password, user.password)) {
      req.session.userId = user.id;
      req.session.userName = user.nombre;
      req.session.userRole = user.rol;
      res.json({ 
        success: true, 
        user: { id: user.id, nombre: user.nombre, rol: user.rol, cedula: user.cedula } 
      });
    } else {
      res.status(401).json({ error: 'Credenciales inválidas' });
    }
  });
});

app.post('/api/logout', (req, res) => {
  req.session.destroy();
  res.json({ success: true });
});

app.get('/api/session', (req, res) => {
  if (req.session.userId) {
    res.json({ 
      authenticated: true, 
      user: { id: req.session.userId, nombre: req.session.userName, rol: req.session.userRole } 
    });
  } else {
    res.json({ authenticated: false });
  }
});

app.post('/api/turnos', requireAuth, (req, res) => {
  const { especialidad, fecha, hora, observaciones } = req.body;
  const userId = req.session.userId;
  db.get(
    'SELECT id FROM turnos WHERE fecha = ? AND hora = ? AND estado != "cancelado"',
    [fecha, hora],
    (err, existing) => {
      if (existing) {
        return res.status(400).json({ error: 'Ese horario ya está ocupado' });
      }
      db.run(
        `INSERT INTO turnos (usuario_id, especialidad, fecha, hora, observaciones) VALUES (?, ?, ?, ?, ?)`,
        [userId, especialidad, fecha, hora, observaciones],
        function(err) {
          if (err) return res.status(500).json({ error: 'Error al crear turno' });
          res.json({ success: true, turnoId: this.lastID, message: 'Turno reservado exitosamente' });
        }
      );
    }
  );
});

app.get('/api/turnos/mis-turnos', requireAuth, (req, res) => {
  db.all(
    `SELECT * FROM turnos WHERE usuario_id = ? ORDER BY fecha DESC, hora DESC`,
    [req.session.userId],
    (err, turnos) => {
      if (err) return res.status(500).json({ error: 'Error al obtener turnos' });
      res.json(turnos);
    }
  );
});

app.get('/api/turnos', requireAdmin, (req, res) => {
  db.all(
    `SELECT t.*, u.nombre, u.cedula, u.telefono FROM turnos t 
     JOIN usuarios u ON t.usuario_id = u.id ORDER BY t.fecha DESC, t.hora DESC`,
    (err, turnos) => {
      if (err) return res.status(500).json({ error: 'Error al obtener turnos' });
      res.json(turnos);
    }
  );
});

app.put('/api/turnos/:id', requireAuth, (req, res) => {
  const { id } = req.params;
  const { estado } = req.body;
  const allowedStates = ['pendiente', 'confirmado', 'completado', 'cancelado'];
  if (!allowedStates.includes(estado)) {
    return res.status(400).json({ error: 'Estado inválido' });
  }
  db.run('UPDATE turnos SET estado = ? WHERE id = ?', [estado, id], function(err) {
    if (err) return res.status(500).json({ error: 'Error al actualizar turno' });
    res.json({ success: true, message: 'Turno actualizado' });
  });
});

app.get('/api/estadisticas', requireAdmin, (req, res) => {
  db.all(`
    SELECT 
      (SELECT COUNT(*) FROM usuarios WHERE rol = 'paciente') as total_pacientes,
      (SELECT COUNT(*) FROM turnos) as total_turnos,
      (SELECT COUNT(*) FROM turnos WHERE estado = 'pendiente') as turnos_pendientes,
      (SELECT COUNT(*) FROM turnos WHERE fecha = date('now')) as turnos_hoy
  `, (err, stats) => {
    if (err) return res.status(500).json({ error: 'Error al obtener estadísticas' });
    res.json(stats[0]);
  });
});

app.get(/(.*)/, (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════════╗
║   Sistema de Gestión de Turnos Médicos    ║
╠════════════════════════════════════════════╣
║  Servidor: http://localhost:${PORT}           ║
║  Admin: 0000000000 / admin123              ║
╚════════════════════════════════════════════╝
  `);
});