// Rutas de Citas
// Ej: POST /citas, PATCH/PUT /citas/:id/estado
// GET /citas/hoy?
const { Router } = require('express');
const router = Router();
const { agendarCita, transicionEstado, getCitasAvanzado } = require('../controllers/citas.controller');

router.route('/')
    .post(agendarCita)
    .get(getCitasAvanzado);
router.patch('/:id/transicion', transicionEstado);

module.exports = router;