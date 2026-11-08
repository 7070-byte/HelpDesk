const { listRecords, findById, createRecord, updateRecord, deleteRecord } = require('../config/database');

const tableName = 'chamados';

exports.listar = (req, res) => res.json(listRecords(tableName));

exports.buscarPorId = (req, res) => {
  const item = findById(tableName, req.params.id);

  if (!item) {
    return res.status(404).json({ message: 'Registro não encontrado.' });
  }

  return res.json(item);
};

exports.criar = (req, res) => {
  const { titulo, descricao, solicitante_id, categoria_id, tecnico_id, prioridade, status } = req.body || {};

  if (!titulo || !descricao || !solicitante_id || !categoria_id) {
    return res.status(400).json({ message: 'Título, descrição, solicitante e categoria são obrigatórios.' });
  }

  const novo = createRecord(tableName, {
    titulo,
    descricao,
    status: status || 'ABERTO',
    prioridade: prioridade || 'MEDIA',
    solicitante_id: Number(solicitante_id),
    categoria_id: Number(categoria_id),
    tecnico_id: tecnico_id ? Number(tecnico_id) : null,
    criado_em: new Date().toISOString(),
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

  const removido = deleteRecord(tableName, req.params.id);

  return removido
    ? res.status(204).send()
    : res.status(400).json({ message: 'Não foi possível remover o registro.' });
};
