const { listRecords } = require('../config/database');

const calcularResumo = () => {
  const chamados = listRecords('chamados');

  return {
    total: chamados.length,
    abertos: chamados.filter((item) => String(item.status).toUpperCase() === 'ABERTO').length,
    emAtendimento: chamados.filter((item) => String(item.status).toUpperCase() === 'EM_ATENDIMENTO').length,
    resolvidos: chamados.filter((item) => String(item.status).toUpperCase() === 'RESOLVIDO').length,
    fechados: chamados.filter((item) => String(item.status).toUpperCase() === 'FECHADO').length,
    porPrioridade: {
      ALTA: chamados.filter((item) => String(item.prioridade).toUpperCase() === 'ALTA').length,
      MEDIA: chamados.filter((item) => String(item.prioridade).toUpperCase() === 'MEDIA').length,
      BAIXA: chamados.filter((item) => String(item.prioridade).toUpperCase() === 'BAIXA').length,
    },
  };
};

exports.resumo = (req, res) => res.json(calcularResumo());

exports.porStatus = (req, res) => {
  const chamados = listRecords('chamados');
  const agrupado = chamados.reduce((acc, item) => {
    const key = String(item.status || 'DESCONHECIDO').toUpperCase();
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  return res.json(agrupado);
};

exports.porTecnico = (req, res) => {
  const chamados = listRecords('chamados');
  const agrupado = chamados.reduce((acc, item) => {
    const key = item.tecnico_id ? `Tecnico ${item.tecnico_id}` : 'Sem Técnico';
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  return res.json(agrupado);
};

exports.porCategoria = (req, res) => {
  const chamados = listRecords('chamados');
  const agrupado = chamados.reduce((acc, item) => {
    const key = item.categoria_id ? `Categoria ${item.categoria_id}` : 'Sem Categoria';
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  return res.json(agrupado);
};
