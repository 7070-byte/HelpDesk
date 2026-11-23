const assert = require('node:assert/strict');
const http = require('node:http');
const test = require('node:test');
const jwt = require('jsonwebtoken');
const app = require('../src/app');
const { deleteRecord } = require('../src/config/database');

const secret = process.env.JWT_SECRET || 'helpdesk-dev-secret';

test('fluxo completo de abertura, atribuição, atendimento e conclusão de chamado', async () => {
  const server = http.createServer(app);
  let chamadoId;
  let tecnicoId;

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}/api`;

  const requisitar = async (caminho, papel, id, metodo, corpo) => {
    const token = jwt.sign({ id, role: papel }, secret);
    const resposta = await fetch(`${baseUrl}${caminho}`, {
      method: metodo,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(corpo ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(corpo ? { body: JSON.stringify(corpo) } : {}),
    });
    const dados = resposta.status === 204 ? null : await resposta.json();
    return { status: resposta.status, dados };
  };

  try {
    const tecnico = await requisitar('/tecnicos', 'ADMIN', 1, 'POST', {
      nome: 'Técnico de teste',
      email: `tecnico-teste-${Date.now()}@helpdesk.com`,
    });
    assert.equal(tecnico.status, 201);
    tecnicoId = tecnico.dados.id;

    const aberturaInvalida = await requisitar('/chamados', 'SOLICITANTE', 1, 'POST', {
      titulo: 'Chamado de teste',
      descricao: 'Descrição do chamado.',
      solicitante_id: 1,
      categoria_id: 1,
      status: 'CONCLUIDO',
    });
    assert.equal(aberturaInvalida.status, 403);

    const abertura = await requisitar('/chamados', 'SOLICITANTE', 1, 'POST', {
      titulo: 'Chamado de teste',
      descricao: 'Descrição do chamado.',
      solicitante_id: 1,
      categoria_id: 1,
    });
    assert.equal(abertura.status, 201);
    chamadoId = abertura.dados.id;
    assert.equal(abertura.dados.status, 'ABERTO');
    assert.equal(abertura.dados.tecnico_id, null);

    const iniciarSemTecnico = await requisitar(`/chamados/${chamadoId}`, 'ADMIN', 1, 'PUT', {
      status: 'EM_ATENDIMENTO',
    });
    assert.equal(iniciarSemTecnico.status, 400);

    const atribuicao = await requisitar(`/chamados/${chamadoId}`, 'ADMIN', 1, 'PUT', {
      tecnico_id: 1,
      prioridade: 'ALTA',
    });
    assert.equal(atribuicao.status, 200);
    assert.equal(atribuicao.dados.tecnico_id, 1);
    assert.equal(atribuicao.dados.prioridade, 'ALTA');

    const trocaTecnico = await requisitar(`/chamados/${chamadoId}`, 'ADMIN', 1, 'PUT', {
      tecnico_id: tecnicoId,
      prioridade: 'BAIXA',
    });
    assert.equal(trocaTecnico.status, 200);
    assert.equal(trocaTecnico.dados.tecnico_id, tecnicoId);
    assert.equal(trocaTecnico.dados.prioridade, 'BAIXA');

    const prioridadeNaoPermitida = await requisitar(`/chamados/${chamadoId}`, 'TECNICO', tecnicoId, 'PUT', {
      prioridade: 'MEDIA',
    });
    assert.equal(prioridadeNaoPermitida.status, 403);

    const alteracaoNaoPermitida = await requisitar(`/chamados/${chamadoId}`, 'TECNICO', tecnicoId, 'PUT', {
      titulo: 'Título alterado',
    });
    assert.equal(alteracaoNaoPermitida.status, 403);

    const tecnicoAnterior = await requisitar(`/chamados/${chamadoId}`, 'TECNICO', 1, 'PUT', {
      status: 'EM_ATENDIMENTO',
    });
    assert.equal(tecnicoAnterior.status, 403);

    const inicio = await requisitar(`/chamados/${chamadoId}`, 'TECNICO', tecnicoId, 'PUT', {
      status: 'EM_ATENDIMENTO',
    });
    assert.equal(inicio.status, 200);
    assert.equal(inicio.dados.status, 'EM_ATENDIMENTO');

    const conclusaoSemSolucao = await requisitar(`/chamados/${chamadoId}`, 'TECNICO', tecnicoId, 'PUT', {
      status: 'CONCLUIDO',
    });
    assert.equal(conclusaoSemSolucao.status, 400);

    const conclusao = await requisitar(`/chamados/${chamadoId}`, 'TECNICO', tecnicoId, 'PUT', {
      status: 'CONCLUIDO',
      solucao: 'Serviço restabelecido.',
    });
    assert.equal(conclusao.status, 200);
    assert.equal(conclusao.dados.status, 'CONCLUIDO');
    assert.equal(conclusao.dados.solucao, 'Serviço restabelecido.');

    const remocaoNaoPermitida = await requisitar(`/chamados/${chamadoId}`, 'TECNICO', tecnicoId, 'DELETE');
    assert.equal(remocaoNaoPermitida.status, 403);

    const remocaoAdmin = await requisitar(`/chamados/${chamadoId}`, 'ADMIN', 1, 'DELETE');
    assert.equal(remocaoAdmin.status, 204);
    chamadoId = null;
  } finally {
    if (chamadoId) {
      deleteRecord('chamados', chamadoId);
    }
    if (tecnicoId) {
      deleteRecord('tecnicos', tecnicoId);
    }
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
});
