const express = require('express');
const router = express.Router();
const documentosController = require('../controllers/documentosController');

router.get('/documentos-financieros', documentosController.obtenerDocumentos);
router.post('/:clienteId/documentos-financieros', documentosController.crearDocumento);
router.get('/:clienteId/documentos-financieros', documentosController.obtenerDocumentosPorCliente);

module.exports = router;