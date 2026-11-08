module.exports = function autorizar(rolesPermitidos = []) {
  const permissoes = Array.isArray(rolesPermitidos) ? rolesPermitidos : [rolesPermitidos];

  return function (req, res, next) {
    const usuario = req.usuario || {};
    const papel = usuario.role || usuario.papel || 'SOLICITANTE';

    if (!permissoes.length) {
      return next();
    }

    if (!permissoes.map((item) => String(item).toUpperCase()).includes(String(papel).toUpperCase())) {
      return res.status(403).json({ message: 'Você não tem permissão para acessar este recurso.' });
    }

    return next();
  };
};
