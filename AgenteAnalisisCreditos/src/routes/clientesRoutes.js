const express = require('express');
const router = express.Router();
const clienteController = require('../controllers/clienteController');

// /clientes
router.get('/', clienteController.obtenerCliente);
router.get('/:id', clienteController.obtenerClientePorID);
router.post('/', clienteController.crearCliente);
router.put('/:id', clienteController.actualizarCliente);
router.delete('/:id', clienteController.eliminarCliente);

module.exports = router;
