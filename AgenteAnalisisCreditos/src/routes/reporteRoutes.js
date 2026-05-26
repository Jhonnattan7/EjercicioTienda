const express = require('express');
const router = express.Router();
const reporteController = require('../controllers/reporteController');
const { verificarRol } = require('../middleware/rol');

router.get('/creditos', verificarRol, reporteController.obtenerReporteCreditos);

module.exports = router;
