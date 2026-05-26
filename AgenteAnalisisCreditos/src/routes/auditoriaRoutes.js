const express = require('express');
const router = express.Router();
const auditoriaController = require('../controllers/auditoriaController');
const { verificarRol } = require('../middleware/rol');

router.get('/:id/auditoria', verificarRol, auditoriaController.obtenerAuditoriaSolicitud);
router.get('/:id/analisis', verificarRol, auditoriaController.obtenerAnalisisSolicitud);

module.exports = router;
