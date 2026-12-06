const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { findOne, createRecord } = require('../config/database');

const secret = process.env.JWT_SECRET || 'helpdesk-dev-secret';

const signToken = (usuario) =>
  jwt.sign(
    {
      id: usuario.id,
      nome: usuario.nome,
      email: usuario.email,
      role: usuario.role || 'SOLICITANTE',
      tecnico_id: usuario.tecnico_id,
      solicitante_id: usuario.solicitante_id,
    },
    secret,
    { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
  );

const sanitizeUser = (usuario) => {
  if (!usuario) {
    return null;
  }

  const { senha, ...safeUser } = usuario;
  return safeUser;
};

exports.login = async (req, res) => {
  const { email, senha } = req.body || {};

  if (!email || !senha) {
    return res.status(400).json({ message: 'Email e senha são obrigatórios.' });
  }

  const usuario = findOne('usuarios', (item) => String(item.email).toLowerCase() === String(email).trim().toLowerCase());

  if (!usuario) {
    return res.status(401).json({ message: 'Credenciais inválidas.' });
  }

  const senhaValida = await bcrypt.compare(senha, usuario.senha);

  if (!senhaValida) {
    return res.status(401).json({ message: 'Credenciais inválidas.' });
  }

  const token = signToken(usuario);

  return res.json({
    token,
    usuario: sanitizeUser(usuario),
  });
};

exports.register = async (req, res) => {
  const { nome, email, senha, role } = req.body || {};

  if (!nome || !email || !senha) {
    return res.status(400).json({ message: 'Nome, email e senha são obrigatórios.' });
  }

  const existente = findOne('usuarios', (item) => String(item.email).toLowerCase() === String(email).trim().toLowerCase());

  if (existente) {
    return res.status(409).json({ message: 'Já existe um usuário com este email.' });
  }

  const senhaHash = await bcrypt.hash(senha, Number(process.env.BCRYPT_SALT_ROUNDS || 10));
  const usuario = createRecord('usuarios', {
    nome,
    email: email.trim(),
    senha: senhaHash,
    role: role || 'SOLICITANTE',
    ativo: true,
  });

  const token = signToken(usuario);

  return res.status(201).json({
    token,
    usuario: sanitizeUser(usuario),
  });
};

exports.me = async (req, res) => {
  const usuario = findOne('usuarios', (item) => Number(item.id) === Number(req.usuario?.id));

  if (!usuario) {
    return res.status(404).json({ message: 'Usuário não encontrado.' });
  }

  return res.json({ usuario: sanitizeUser(usuario) });
};
