const express = require('express');
const controller = require('../controllers/chamados.controller');
const autenticar = require('../middlewares/autenticar');
const autorizar = require('../middlewares/autorizar');

const router = express.Router();

router.use(autenticar);
router.get('/', autorizar(['ADMIN', 'TECNICO', 'SOLICITANTE']), controller.listar);
router.get('/:id', autorizar(['ADMIN', 'TECNICO', 'SOLICITANTE']), controller.buscarPorId);
router.post('/', autorizar(['ADMIN', 'TECNICO', 'SOLICITANTE']), controller.criar);
router.put('/:id', autorizar(['ADMIN', 'TECNICO']), controller.atualizar);
router.delete('/:id', autorizar(['ADMIN']), controller.remover);

module.exports = router;
