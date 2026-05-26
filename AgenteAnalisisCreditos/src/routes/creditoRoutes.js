const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/creditoController');
const { verificarRol }  = require('../middleware/rol');

router.use(verificarRol);

// /solicitudes-credito
router.post('/', ctrl.crearSolicitudCredito);
router.patch('/:id/enviar', ctrl.enviarSolicitud);
router.patch('/:id/decidir', ctrl.decidirSolicitud);
router.get('/', ctrl.obtenerSolicitudes);
router.get('/:id', ctrl.obtenerSolicitudPorId);

module.exports = router;
