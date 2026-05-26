const roles = ['cliente', 'agente', 'analista'];

exports.verificarRol = (req, res, next) => {
  const rol = req.headers['x-rol'];

  if (!rol || !roles.includes(rol)) {
    return res.status(400).json({
      message: `Header "x-rol" requerido. Valores validos: ${roles}`
    });
  }

  req.rol = rol;
  next();
};
