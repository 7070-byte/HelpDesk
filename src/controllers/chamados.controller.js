const { listRecords, findById, createRecord, updateRecord, deleteRecord } = require('../config/database');

const tableName = 'chamados';
const prioridades = ['BAIXA', 'MEDIA', 'ALTA'];
const statusPermitidos = ['ABERTO', 'EM_ATENDIMENTO', 'CONCLUIDO'];

const papelDoUsuario = (req) => String(req.usuario?.role || req.usuario?.papel || 'SOLICITANTE').toUpperCase();
const temCampo = (objeto, campo) => Object.prototype.hasOwnProperty.call(objeto, campo);
const podeVisualizar = (req, chamado) => {
  const papel = papelDoUsuario(req);
  if (papel === 'ADMIN') return true;
  if (papel === 'TECNICO') {
    return Number(chamado.tecnico_id) === Number(req.usuario?.tecnico_id || req.usuario?.id);
  }
  return Number(chamado.solicitante_id) === Number(req.usuario?.solicitante_id || req.usuario?.id);
};

exports.listar = (req, res) => {
  const status = req.query.status === undefined ? null : String(req.query.status).trim().toUpperCase();
  const prioridade = req.query.prioridade === undefined ? null : String(req.query.prioridade).trim().toUpperCase();

  if (status && !statusPermitidos.includes(status)) {
    return res.status(400).json({ message: 'Status inválido.' });
  }
  if (prioridade && !prioridades.includes(prioridade)) {
    return res.status(400).json({ message: 'Prioridade inválida.' });
  }

  const chamados = listRecords(tableName).filter((item) => podeVisualizar(req, item));
  const filtrados = chamados.filter((item) =>
    (!status || String(item.status).toUpperCase() === status) &&
    (!prioridade || String(item.prioridade).toUpperCase() === prioridade)
  );
  return res.json(filtrados);
};

exports.buscarPorId = (req, res) => {
  const item = findById(tableName, req.params.id);

  if (!item) {
    return res.status(404).json({ message: 'Registro não encontrado.' });
  }

  if (!podeVisualizar(req, item)) {
    return res.status(404).json({ message: 'Registro não encontrado.' });
  }

  return res.json(item);
};

exports.criar = (req, res) => {
  const body = req.body || {};
  const { titulo, descricao, solicitante_id, categoria_id } = body;
  const camposPermitidos = papelDoUsuario(req) === 'ADMIN'
    ? ['titulo', 'descricao', 'solicitante_id', 'categoria_id', 'tecnico_id', 'prioridade']
    : ['titulo', 'descricao', 'solicitante_id', 'categoria_id'];
  const camposInvalidos = Object.keys(body).filter((campo) => !camposPermitidos.includes(campo));

  if (camposInvalidos.length) {
    return res.status(403).json({ message: 'Você não tem permissão para informar estes campos.' });
  }

  if (!titulo || !descricao || !solicitante_id || !categoria_id) {
    return res.status(400).json({ message: 'Título, descrição, solicitante e categoria são obrigatórios.' });
  }

  const prioridade = body.prioridade === undefined ? 'MEDIA' : String(body.prioridade).trim().toUpperCase();
  if (!prioridades.includes(prioridade)) {
    return res.status(400).json({ message: 'Prioridade inválida.' });
  }

  let tecnicoId = null;
  if (temCampo(body, 'tecnico_id') && body.tecnico_id !== null) {
    tecnicoId = Number(body.tecnico_id);
    if (!Number.isInteger(tecnicoId) || !findById('tecnicos', tecnicoId)) {
      return res.status(400).json({ message: 'Técnico responsável inválido.' });
    }
  }

  const novo = createRecord(tableName, {
    titulo,
    descricao,
    status: 'ABERTO',
    prioridade,
    solicitante_id: Number(solicitante_id),
    categoria_id: Number(categoria_id),
    tecnico_id: tecnicoId,
    criado_em: new Date().toISOString(),
  });

  return res.status(201).json(novo);
};

exports.atualizar = (req, res) => {
  const item = findById(tableName, req.params.id);

  if (!item) {
    return res.status(404).json({ message: 'Registro não encontrado.' });
  }

  const body = req.body || {};
  const papel = papelDoUsuario(req);
  const camposPermitidos = papel === 'ADMIN'
    ? ['tecnico_id', 'prioridade', 'status', 'solucao']
    : ['status', 'solucao'];
  const camposInvalidos = Object.keys(body).filter((campo) => !camposPermitidos.includes(campo));

  if (camposInvalidos.length) {
    return res.status(403).json({ message: 'Você não tem permissão para alterar estes campos.' });
  }

  if (!Object.keys(body).length) {
    return res.status(400).json({ message: 'Informe ao menos um campo permitido para atualização.' });
  }

  if (papel === 'TECNICO' && Number(item.tecnico_id) !== Number(req.usuario?.id)) {
    return res.status(403).json({ message: 'Você só pode atualizar chamados atribuídos a você.' });
  }

  const alteracoes = {};
  if (temCampo(body, 'tecnico_id')) {
    if (body.tecnico_id === null) {
      alteracoes.tecnico_id = null;
    } else {
      const tecnicoId = Number(body.tecnico_id);
      if (!Number.isInteger(tecnicoId) || !findById('tecnicos', tecnicoId)) {
        return res.status(400).json({ message: 'Técnico responsável inválido.' });
      }
      alteracoes.tecnico_id = tecnicoId;
    }
  }

  if (temCampo(body, 'prioridade')) {
    const prioridade = String(body.prioridade).trim().toUpperCase();
    if (!prioridades.includes(prioridade)) {
      return res.status(400).json({ message: 'Prioridade inválida.' });
    }
    alteracoes.prioridade = prioridade;
  }

  if (temCampo(body, 'status')) {
    const status = String(body.status).trim().toUpperCase();
    if (!statusPermitidos.includes(status)) {
      return res.status(400).json({ message: 'Status inválido.' });
    }
    alteracoes.status = status;
  }

  if (temCampo(body, 'solucao')) {
    if (typeof body.solucao !== 'string') {
      return res.status(400).json({ message: 'A solução deve ser um texto.' });
    }
    alteracoes.solucao = body.solucao.trim();
  }

  const tecnicoIdFinal = temCampo(alteracoes, 'tecnico_id') ? alteracoes.tecnico_id : item.tecnico_id;
  const statusFinal = temCampo(alteracoes, 'status') ? alteracoes.status : item.status;
  const solucaoFinal = temCampo(alteracoes, 'solucao') ? alteracoes.solucao : item.solucao;

  if (statusFinal === 'EM_ATENDIMENTO' && !tecnicoIdFinal) {
    return res.status(400).json({ message: 'Atribua um técnico responsável antes de iniciar o atendimento.' });
  }

  if (statusFinal === 'CONCLUIDO' && (!tecnicoIdFinal || !String(solucaoFinal || '').trim())) {
    return res.status(400).json({ message: 'Um técnico responsável e a solução são obrigatórios para concluir o chamado.' });
  }

  return res.json(updateRecord(tableName, req.params.id, alteracoes));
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
