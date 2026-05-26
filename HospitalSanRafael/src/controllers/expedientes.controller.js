const { entradasExpediente } = require('../models/entradaExpediente.model');
const agregarEntradaExpediente = (req, res) => {
    const pacienteId = Number.parseInt(req.params.idPaciente, 10);
    const { citaAsociada, fecha, diagnostico, medicamentos, indicaciones, proximaCitaSugerida, medicoQueAtiende } = req.body;
    if (Number.isNaN(pacienteId)) {
        return res.status(400).json({ error: "ID de paciente inválido." });
    }
    if (!diagnostico || !medicoQueAtiende) {
        return res.status(400).json({ 
            error: "Datos incompletos", 
            detalle: "El diagnóstico y el médico que atiende son obligatorios para guardar el expediente." 
        });
    }
    const nuevoId = entradasExpediente.length > 0 ? entradasExpediente[entradasExpediente.length - 1].id + 1 : 1;
    const nuevaEntrada = {
        id: nuevoId,
        pacienteId,
        citaAsociada: citaAsociada || null,
        fecha: fecha || new Date().toISOString(),
        diagnostico,
        medicamentos: medicamentos || [],
        indicaciones: indicaciones || "",
        proximaCitaSugerida: proximaCitaSugerida || null,
        medicoQueAtiende
    };
    entradasExpediente.push(nuevaEntrada);
    res.status(201).json({
        mensaje: "Entrada de expediente agregada exitosamente",
        entrada: nuevaEntrada
    });
};
const obtenerHistorialClinico = (req, res) => {
    const pacienteId = Number.parseInt(req.params.idPaciente, 10);
    if (Number.isNaN(pacienteId)) {
        return res.status(400).json({ error: "ID de paciente inválido." });
    }
    const historialPaciente = entradasExpediente.filter(e => e.pacienteId === pacienteId);
    if (historialPaciente.length === 0) {
        return res.status(404).json({ error: "No se encontraron registros clínicos para este paciente." });
    }
    const historialOrdenado = historialPaciente.sort((a, b) => {
        return new Date(a.fecha) - new Date(b.fecha);
    });
    res.json({
        pacienteId,
        totalRegistros: historialOrdenado.length,
        historial: historialOrdenado
    });
};
module.exports = {
    agregarEntradaExpediente,
    obtenerHistorialClinico
};
