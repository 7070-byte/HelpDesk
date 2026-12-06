const { listRecords, query } = require('../config/database');

const chamadosVisiveis = (req) => {
  const chamados = listRecords('chamados');
  if (String(req.usuario?.role || '').toUpperCase() === 'TECNICO') {
    const tecnicoId = req.usuario?.tecnico_id || req.usuario?.id;
    return chamados.filter((item) => Number(item.tecnico_id) === Number(tecnicoId));
  }
  return chamados;
};

const calcularResumo = (req) => {
  const chamados = chamadosVisiveis(req);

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

exports.resumo = (req, res) => res.json(calcularResumo(req));

exports.porStatus = async (req, res) => {
  const papel = String(req.usuario?.role || '').toUpperCase();
  const filtroTecnico = papel === 'TECNICO';
  const sql = `SELECT status, COUNT(*) AS quantidade FROM chamados${filtroTecnico ? ' WHERE tecnico_id = ?' : ''} GROUP BY status`;
  const params = filtroTecnico ? [req.usuario?.tecnico_id || req.usuario?.id] : [];
  const linhas = await query(sql, params);
  const agrupado = linhas.reduce((acc, linha) => {
    acc[String(linha.status || 'DESCONHECIDO').toUpperCase()] = Number(linha.quantidade);
    return acc;
  }, {});
  return res.json(agrupado);
};

exports.porTecnico = (req, res) => {
  const chamados = chamadosVisiveis(req);
  const agrupado = chamados.reduce((acc, item) => {
    const key = item.tecnico_id ? `Tecnico ${item.tecnico_id}` : 'Sem Técnico';
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  return res.json(agrupado);
};

exports.porCategoria = (req, res) => {
  const chamados = chamadosVisiveis(req);
  const agrupado = chamados.reduce((acc, item) => {
    const key = item.categoria_id ? `Categoria ${item.categoria_id}` : 'Sem Categoria';
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  return res.json(agrupado);
};
