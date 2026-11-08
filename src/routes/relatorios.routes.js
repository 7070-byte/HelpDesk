const express = require('express');
const controller = require('../controllers/relatorios.controller');
const autenticar = require('../middlewares/autenticar');
const autorizar = require('../middlewares/autorizar');

const router = express.Router();

router.use(autenticar);
router.get('/resumo', autorizar(['ADMIN', 'TECNICO']), controller.resumo);
router.get('/status', autorizar(['ADMIN', 'TECNICO']), controller.porStatus);
router.get('/tecnico', autorizar(['ADMIN', 'TECNICO']), controller.porTecnico);
router.get('/categoria', autorizar(['ADMIN', 'TECNICO']), controller.porCategoria);

module.exports = router;
