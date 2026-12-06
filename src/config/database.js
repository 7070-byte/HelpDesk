const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');
const dotenv = require('dotenv');

dotenv.config();

const store = {
  usuarios: [],
  tecnicos: [],
  solicitantes: [],
  categorias: [],
  chamados: [],
};

const ensureSeed = () => {
  if (store.usuarios.length > 0) {
    return;
  }

  const senhaPadrao = bcrypt.hashSync('123456', Number(process.env.BCRYPT_SALT_ROUNDS || 10));

  store.usuarios.push(
    {
      id: 1,
      nome: 'Administrador',
      email: 'admin@helpdesk.com',
      senha: senhaPadrao,
      role: 'ADMIN',
      ativo: true,
    },
    {
      id: 2,
      nome: 'Técnico Admin',
      email: 'tecnico@helpdesk.com',
      senha: senhaPadrao,
      role: 'TECNICO',
      tecnico_id: 1,
      ativo: true,
    },
    {
      id: 3,
      nome: 'Solicitante Padrão',
      email: 'solicitante@helpdesk.com',
      senha: senhaPadrao,
      role: 'SOLICITANTE',
      solicitante_id: 1,
      ativo: true,
    }
  );

  store.tecnicos.push(
    {
      id: 1,
      nome: 'Técnico Admin',
      email: 'admin@helpdesk.com',
      especialidade: 'Infraestrutura',
      ativo: true,
    }
  );

  store.solicitantes.push(
    {
      id: 1,
      nome: 'Solicitante Padrão',
      email: 'solicitante@helpdesk.com',
      telefone: '(11) 99999-0000',
      ativo: true,
    }
  );

  store.categorias.push(
    { id: 1, nome: 'Infraestrutura', descricao: 'Problemas de rede, servidores e hardware.' },
    { id: 2, nome: 'Software', descricao: 'Falhas em sistemas e aplicações.' },
    { id: 3, nome: 'Suporte', descricao: 'Dúvidas e suporte operacional.' }
  );

  store.chamados.push(
    {
      id: 1,
      titulo: 'Servidor indisponível',
      descricao: 'O servidor principal está com falha de rede.',
      status: 'ABERTO',
      prioridade: 'ALTA',
      solicitante_id: 1,
      categoria_id: 1,
      tecnico_id: 1,
      criado_em: new Date().toISOString(),
    }
  );
};

ensureSeed();

let pool = null;

const config = {
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
};

if (config.host && config.user && config.database) {
  try {
    pool = mysql.createPool(config);
  } catch (error) {
    pool = null;
  }
}

const readTable = (tableName) => {
  ensureSeed();
  return (store[tableName] || []).map((item) => ({ ...item }));
};

const findOne = (tableName, predicate) => {
  ensureSeed();
  return (store[tableName] || []).find(predicate) || null;
};

const findById = (tableName, id) => {
  ensureSeed();
  const numericId = Number(id);
  return (store[tableName] || []).find((item) => Number(item.id) === numericId) || null;
};

const createRecord = (tableName, payload) => {
  ensureSeed();
  const table = store[tableName] || [];
  const nextId = table.length ? Math.max(...table.map((item) => Number(item.id || 0))) + 1 : 1;
  const record = { ...payload, id: payload.id ?? nextId };
  table.push(record);
  return { ...record };
};

const updateRecord = (tableName, id, payload) => {
  ensureSeed();
  const table = store[tableName] || [];
  const index = table.findIndex((item) => Number(item.id) === Number(id));

  if (index === -1) {
    return null;
  }

  const updated = { ...table[index], ...payload, id: Number(id) };
  table[index] = updated;
  return { ...updated };
};

const deleteRecord = (tableName, id) => {
  ensureSeed();
  const table = store[tableName] || [];
  const initialLength = table.length;
  const next = table.filter((item) => Number(item.id) !== Number(id));
  store[tableName] = next;
  return initialLength !== next.length;
};

const parseValue = (value) => {
  if (Array.isArray(value)) {
    return value;
  }

  if (typeof value === 'string') {
    if (value.toLowerCase() === 'null') {
      return null;
    }

    return value;
  }

  return value;
};

const runFallbackQuery = async (sql, params = []) => {
  ensureSeed();
  const normalized = sql.trim();
  const lower = normalized.toLowerCase();

  if (lower.startsWith('select')) {
    const tableMatch = normalized.match(/from\s+([a-z_]+)/i);
    const tableName = tableMatch ? tableMatch[1].toLowerCase() : null;

    if (!tableName || !store[tableName]) {
      return [];
    }

    let rows = readTable(tableName);

    if (lower.includes('where')) {
      const whereMatch = normalized.match(/where\s+([\w.]+)\s*=\s*\?/i);
      if (whereMatch) {
        const field = whereMatch[1];
        const value = parseValue(params[0]);
        rows = rows.filter((item) => String(item[field]) === String(value));
      }
    }

    const groupMatch = normalized.match(/group\s+by\s+([\w.]+)/i);
    if (groupMatch && /count\s*\(\s*\*\s*\)/i.test(normalized)) {
      const field = groupMatch[1].split('.').pop();
      const agrupado = rows.reduce((acc, item) => {
        const key = item[field];
        acc[key] = (acc[key] || 0) + 1;
        return acc;
      }, {});
      return Object.entries(agrupado).map(([key, quantidade]) => ({
        [field]: key,
        quantidade,
      }));
    }

    return rows;
  }

  if (lower.startsWith('insert')) {
    const tableMatch = normalized.match(/into\s+([a-z_]+)/i);
    const tableName = tableMatch ? tableMatch[1].toLowerCase() : null;

    if (!tableName || !store[tableName]) {
      return { affectedRows: 0 };
    }

    const fieldsMatch = normalized.match(/\(([^)]+)\)/g);
    const fields = fieldsMatch && fieldsMatch[1] ? fieldsMatch[1].split(',').map((field) => field.trim().replace(/`/g, '')) : [];
    const payload = {};
    fields.forEach((field, index) => {
      payload[field] = parseValue(params[index]);
    });

    const saved = createRecord(tableName, payload);
    return { insertId: saved.id, affectedRows: 1 };
  }

  if (lower.startsWith('update')) {
    const tableMatch = normalized.match(/update\s+([a-z_]+)/i);
    const tableName = tableMatch ? tableMatch[1].toLowerCase() : null;

    if (!tableName || !store[tableName]) {
      return { affectedRows: 0 };
    }

    const idMatch = normalized.match(/where\s+id\s*=\s*\?/i);
    const idValue = idMatch ? params[params.length - 1] : null;
    const fields = normalized.match(/set\s+(.+)\s+where/i);

    if (!fields || !idValue) {
      return { affectedRows: 0 };
    }

    const assignment = fields[1].split(',').map((chunk) => chunk.trim());
    const payload = {};
    assignment.forEach((entry, index) => {
      const [key, value] = entry.split('=');
      if (key && value) {
        payload[key.trim()] = value.trim().replace(/['"]/g, '');
      }
    });

    return updateRecord(tableName, idValue, payload) ? { affectedRows: 1 } : { affectedRows: 0 };
  }

  if (lower.startsWith('delete')) {
    const tableMatch = normalized.match(/from\s+([a-z_]+)/i);
    const tableName = tableMatch ? tableMatch[1].toLowerCase() : null;

    if (!tableName || !store[tableName]) {
      return { affectedRows: 0 };
    }

    const idValue = params[0];
    return deleteRecord(tableName, idValue) ? { affectedRows: 1 } : { affectedRows: 0 };
  }

  return { affectedRows: 0 };
};

let poolReady = false;

(async () => {
  if (!pool) {
    poolReady = false;
    return;
  }

  try {
    await pool.query('SELECT 1');
    poolReady = true;
  } catch (error) {
    poolReady = false;
  }
})();

const query = async (sql, params = []) => {
  if (poolReady && pool) {
    const [rows] = await pool.execute(sql, params);
    return rows;
  }

  return runFallbackQuery(sql, params);
};

module.exports = {
  store,
  pool,
  query,
  execute: query,
  findOne,
  findById,
  createRecord,
  updateRecord,
  deleteRecord,
  listRecords: readTable,
  ensureSeed,
  isReady: () => poolReady,
};
