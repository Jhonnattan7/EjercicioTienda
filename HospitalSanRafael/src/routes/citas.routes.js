const express = require('express');
const router = express.Router();
const citasController = require('../controllers/citas.controller');

router.post('/', citasController.agendarCita);
router.get('/', citasController.getCitasAvanzado); 
router.patch('/:id/transicion', citasController.transicionEstado);

module.exports = router;