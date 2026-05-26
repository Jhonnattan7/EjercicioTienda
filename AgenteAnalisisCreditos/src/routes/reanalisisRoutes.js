const express = require('express');
const router = express.Router();
const reanalisisController = require('../controllers/reanalisisController');
const { verificarRol } = require('../middleware/rol');

router.use(verificarRol);

router.patch('/:id/solicitar-informacion', reanalisisController.solicitarInformacion);
router.patch('/:id/completar-informacion', reanalisisController.completarInformacion);
router.post('/:id/reanalizar', reanalisisController.reanalizarSolicitud);

module.exports = router;
