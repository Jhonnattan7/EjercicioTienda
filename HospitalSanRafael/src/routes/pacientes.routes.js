// Rutas de Pacientes
// Ej: GET /pacientes, POST /pacientes, GET /pacientes/:id
// Rutas anidadas de expediente:
// POST /pacientes/:pacienteId/expediente
// GET /pacientes/:pacienteId/expediente
const { Router } = require('express');
const router = Router();
const { getPacientes, createPaciente, addEntradaExpediente, getExpediente } = require('../controllers/pacientes.controller');

router.route('/')
    .get(getPacientes)
    .post(createPaciente);
router.route('/:pacienteId/expediente')
    .get(getExpediente)
    .post(addEntradaExpediente);

module.exports = router;