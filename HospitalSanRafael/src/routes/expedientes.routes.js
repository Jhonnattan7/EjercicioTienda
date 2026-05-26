const express = require('express');
const router = express.Router({ mergeParams: true });
const expedientesController = require('../controllers/expedientes.controller');
const { verificarAccesoMedico } = require('../middlewares/auth.middleware');

router.use(verificarAccesoMedico);
router.get('/', expedientesController.obtenerHistorialClinico); // GET /pacientes/:idPaciente/expediente
router.post('/', expedientesController.agregarEntradaExpediente); // POST /pacientes/:idPaciente/expediente

module.exports = router;
