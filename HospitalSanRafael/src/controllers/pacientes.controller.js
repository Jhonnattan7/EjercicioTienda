// Controlador de Pacientes y su Expediente
// - CRUD de pacientes
// - Buscar pacientes por nombre, DUI o número de expediente (query params)
// - Subrecurso: Agregar entrada al expediente
// - Subrecurso: Ver historial clínico completo (ordenado cronológicamente)
const Paciente = require('../models/paciente.model');
const EntradaExpediente = require('../models/entradaExpediente.model');
const pacientesCtrl = {};
pacientesCtrl.getPacientes = async (req, res) => {
    try {
        const { nombre, dui, tipoSangre } = req.query;
        let filtro = {};

        if (nombre) filtro.nombreCompleto = { $regex: nombre, $options: 'i' };
        if (dui) filtro.dui = dui;
        if (tipoSangre) filtro.tipoSangre = tipoSangre;

        const pacientes = await Paciente.find(filtro);
        res.status(200).json(pacientes);
    } catch (error) {
        res.status(500).json({ error: 'Error interno del servidor', detalles: error.message });
    }
};

pacientesCtrl.createPaciente = async (req, res) => {
    try {
        const nuevoPaciente = new Paciente(req.body);
        await nuevoPaciente.save();
        res.status(201).json({ mensaje: 'Paciente registrado exitosamente', paciente: nuevoPaciente });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(400).json({ error: 'Transición inválida: Ya existe un paciente con este DUI' });
        }
        res.status(400).json({ error: 'Error de validación al registrar paciente', detalles: error.message });
    }
};
pacientesCtrl.addEntradaExpediente = async (req, res) => {
    try {
        const { pacienteId } = req.params;
        const pacienteExiste = await Paciente.findById(pacienteId);

        if (!pacienteExiste) {
            return res.status(404).json({ error: 'Paciente no encontrado' });
        }

        const nuevaEntrada = new EntradaExpediente({ ...req.body, pacienteId });
        await nuevaEntrada.save();
        res.status(201).json({ mensaje: 'Registro clínico guardado de forma inmutable', entrada: nuevaEntrada });
    } catch (error) {
        res.status(400).json({ error: 'Error al registrar en el expediente', detalles: error.message });
    }
};

pacientesCtrl.getExpediente = async (req, res) => {
    try {
        const { pacienteId } = req.params;
        const expediente = await EntradaExpediente.find({ pacienteId })
            .populate('medicoId', 'nombre especialidad')
            .sort({ createdAt: -1 });

        res.status(200).json(expediente);
    } catch (error) {
        res.status(500).json({ error: 'Error al obtener el expediente clínico', detalles: error.message });
    }
};

module.exports = pacientesCtrl;