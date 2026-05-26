const express = require('express');
const router = express.Router();
const pacientesController = require('../controllers/pacientes.controller');

router.get('/', pacientesController.getPacientes);
router.post('/', pacientesController.createPaciente);
router.get('/:pacienteId/expediente', pacientesController.getExpediente);
router.post('/:pacienteId/expediente', pacientesController.addEntradaExpediente);

module.exports = router;