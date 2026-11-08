const express = require('express');
const controller = require('../controllers/auth.controller');
const autenticar = require('../middlewares/autenticar');

const router = express.Router();

router.post('/login', controller.login);
router.post('/register', controller.register);
router.get('/me', autenticar, controller.me);

module.exports = router;
