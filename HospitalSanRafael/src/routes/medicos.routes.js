const express = require('express');
const router = express.Router();
const medicosController = require('../controllers/medicos.controller');

router.get('/', medicosController.obtenerMedicos); // Obtener todos los medicos
router.get('/:id', medicosController.obtenerMedicoPorId); // Obtener medico por ID
router.post('/', medicosController.crearMedico); // Crear medico
router.patch('/:id', medicosController.actualizarMedico); // Actualizar medico
router.put('/:id', medicosController.actualizarMedico);
router.delete('/:id', medicosController.eliminarMedico); // Eliminar medico

module.exports = router;
