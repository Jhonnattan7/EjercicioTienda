const express = require('express');
const router = express.Router();
const creditoActivoController = require('../controllers/creditoActivoController');
const { verificarRol } = require('../middleware/rol');

router.get('/', verificarRol, creditoActivoController.obtenerCreditos);
router.get('/:id', verificarRol, creditoActivoController.obtenerCreditoPorId);
router.post('/', verificarRol, creditoActivoController.crearCredito);
router.put('/:id', verificarRol, creditoActivoController.actualizarCredito);
router.delete('/:id', verificarRol, creditoActivoController.cancelarCredito);
router.post('/:id/pagos', verificarRol, creditoActivoController.registrarPago);
router.get('/:id/pagos', verificarRol, creditoActivoController.obtenerPagos);

module.exports = router;
