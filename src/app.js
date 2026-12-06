const express = require('express');
const authRoutes = require('./routes/auth.routes');
const tecnicosRoutes = require('./routes/tecnicos.routes');
const solicitantesRoutes = require('./routes/solicitantes.routes');
const categoriasRoutes = require('./routes/categorias.routes');
const chamadosRoutes = require('./routes/chamados.routes');
const relatoriosRoutes = require('./routes/relatorios.routes');
const autenticar = require('./middlewares/autenticar');

const app = express();

app.use(express.json({ limit: '1mb' }));
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');

  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }

  return next();
});

app.get('/health', autenticar, (req, res) => {
  res.json({ ok: true, service: 'helpdesk-api', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/tecnicos', tecnicosRoutes);
app.use('/api/solicitantes', solicitantesRoutes);
app.use('/api/categorias', categoriasRoutes);
app.use('/api/chamados', chamadosRoutes);
app.use('/api/relatorios', relatoriosRoutes);

app.use((error, req, res, next) => {
  if (error) {
    return res.status(500).json({ message: error.message || 'Erro interno do servidor.' });
  }

  return next();
});

module.exports = app;
