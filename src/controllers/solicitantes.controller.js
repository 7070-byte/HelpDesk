const { listRecords, findById, createRecord, updateRecord, deleteRecord } = require('../config/database');

const tableName = 'solicitantes';

exports.listar = (req, res) => res.json(listRecords(tableName));

exports.buscarPorId = (req, res) => {
  const item = findById(tableName, req.params.id);

  if (!item) {
    return res.status(404).json({ message: 'Registro não encontrado.' });
  }

  return res.json(item);
};

exports.criar = (req, res) => {
  const { nome, email, telefone, ativo } = req.body || {};

  if (!nome || !email) {
    return res.status(400).json({ message: 'Nome e email são obrigatórios.' });
  }

  const novo = createRecord(tableName, {
    nome,
    email,
    telefone: telefone || '',
    ativo: ativo !== undefined ? ativo : true,
  });

  return res.status(201).json(novo);
};

exports.atualizar = (req, res) => {
  const item = findById(tableName, req.params.id);

  if (!item) {
    return res.status(404).json({ message: 'Registro não encontrado.' });
  }

  return res.json(updateRecord(tableName, req.params.id, req.body || {}));
};

exports.remover = (req, res) => {
  const item = findById(tableName, req.params.id);

  if (!item) {
    return res.status(404).json({ message: 'Registro não encontrado.' });
  }

  const possuiChamados = listRecords('chamados').some((chamado) => Number(chamado.solicitante_id) === Number(item.id));
  const possuiContas = listRecords('usuarios').some((usuario) =>
    Number(usuario.solicitante_id) === Number(item.id) ||
    (String(usuario.role).toUpperCase() === 'SOLICITANTE' && String(usuario.email).toLowerCase() === String(item.email).toLowerCase())
  );
  if (possuiChamados || possuiContas) {
    return res.status(409).json({ message: 'Não é possível excluir um solicitante com chamados ou contas vinculados.' });
  }

  const removido = deleteRecord(tableName, req.params.id);

  return removido
    ? res.status(204).send()
    : res.status(400).json({ message: 'Não foi possível remover o registro.' });
};
