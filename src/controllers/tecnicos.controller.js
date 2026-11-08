const { listRecords, findById, createRecord, updateRecord, deleteRecord } = require('../config/database');

const tableName = 'tecnicos';

exports.listar = (req, res) => {
  return res.json(listRecords(tableName));
};

exports.buscarPorId = (req, res) => {
  const item = findById(tableName, req.params.id);

  if (!item) {
    return res.status(404).json({ message: 'Registro não encontrado.' });
  }

  return res.json(item);
};

exports.criar = (req, res) => {
  const { nome, email, especialidade, ativo } = req.body || {};

  if (!nome || !email) {
    return res.status(400).json({ message: 'Nome e email são obrigatórios.' });
  }

  const novo = createRecord(tableName, {
    nome,
    email,
    especialidade: especialidade || 'Geral',
    ativo: ativo !== undefined ? ativo : true,
  });

  return res.status(201).json(novo);
};

exports.atualizar = (req, res) => {
  const item = findById(tableName, req.params.id);

  if (!item) {
    return res.status(404).json({ message: 'Registro não encontrado.' });
  }

  const atualizado = updateRecord(tableName, req.params.id, req.body || {});
  return res.json(atualizado);
};

exports.remover = (req, res) => {
  const item = findById(tableName, req.params.id);

  if (!item) {
    return res.status(404).json({ message: 'Registro não encontrado.' });
  }

  const removido = deleteRecord(tableName, req.params.id);

  return removido
    ? res.status(204).send()
    : res.status(400).json({ message: 'Não foi possível remover o registro.' });
};
