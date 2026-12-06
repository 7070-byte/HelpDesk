const express = require('express');
const controller = require('../controllers/solicitantes.controller');
const autenticar = require('../middlewares/autenticar');
const autorizar = require('../middlewares/autorizar');

const router = express.Router();

router.use(autenticar);
router.get('/', autorizar(['ADMIN']), controller.listar);
router.get('/:id', autorizar(['ADMIN']), controller.buscarPorId);
router.post('/', autorizar(['ADMIN']), controller.criar);
router.put('/:id', autorizar(['ADMIN']), controller.atualizar);
router.delete('/:id', autorizar(['ADMIN']), controller.remover);

module.exports = router;
