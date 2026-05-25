// Controlador de Citas
// - Agendar cita (validar disponibilidad del médico)
// - Cambiar estado (programada -> en curso -> completada | cancelada) con errores 400 si es transición inválida
// - Citas del día por departamento
const Cita = require('../models/cita.model');
const Medico = require('../models/medico.model');

const citasCtrl = {};

citasCtrl.agendarCita = async (req, res) => {
    try {
        const { medicoId, pacienteId, fechaHora, motivo, departamento } = req.body;
        const date = new Date(fechaHora);

        const diasSemana = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
        const diaCita = diasSemana[date.getDay()];

        const horaCita = date.getHours().toString().padStart(2, '0') + ':' +
            date.getMinutes().toString().padStart(2, '0');

        const medico = await Medico.findById(medicoId);
        if (!medico) return res.status(404).json({ error: 'Médico no encontrado' });

        const horarioLaboral = medico.horario.find(h => h.dia.toLowerCase() === diaCita);

        if (!horarioLaboral) {
            return res.status(400).json({ error: `Transición inválida: El médico no labora los días ${diaCita}` });
        }

        if (horaCita < horarioLaboral.horaInicio || horaCita > horarioLaboral.horaFin) {
            return res.status(400).json({
                error: `El médico atiende de ${horarioLaboral.horaInicio} a ${horarioLaboral.horaFin}`
            });
        }

        const citaExistente = await Cita.findOne({ medico: medicoId, fechaHora, estado: { $in: ['programada', 're-programada'] } });
        if (citaExistente) {
            return res.status(409).json({ error: 'El médico ya tiene una cita agendada en ese horario' });
        }

        const nuevaCita = new Cita({
            paciente: pacienteId,
            medico: medicoId,
            fechaHora,
            motivo,
            departamento
        });

        await nuevaCita.save();
        res.status(201).json({ mensaje: 'Cita programada exitosamente', cita: nuevaCita });

    } catch (error) {
        res.status(500).json({ error: 'Error interno al agendar la cita', detalles: error.message });
    }
};
citasCtrl.transicionEstado = async (req, res) => {
    try {
        const { id } = req.params;
        const { nuevoEstado, justificacion } = req.body;

        const cita = await Cita.findById(id);
        if (!cita) return res.status(404).json({ error: 'Cita no encontrada' });
        const transicionesPermitidas = {
            'programada': ['en curso', 'cancelada', 're-programada'],
            're-programada': ['en curso', 'cancelada'],
            'en curso': ['completada'],
            'completada': [],
            'cancelada': []
        };

        const permitidas = transicionesPermitidas[cita.estado];

        if (!permitidas.includes(nuevoEstado)) {
            return res.status(400).json({
                error: 'Transición de estado inválida',
                mensaje: `Una cita '${cita.estado}' no puede pasar a '${nuevoEstado}'`
            });
        }
        if (nuevoEstado === 'cancelada' && !justificacion) {
            return res.status(400).json({ error: 'Se requiere una justificación para cancelar la cita' });
        }

        cita.estado = nuevoEstado;
        if (justificacion) cita.justificacionCancelacion = justificacion;

        await cita.save();
        res.status(200).json({ mensaje: `Transición exitosa a ${nuevoEstado}`, cita });
    } catch (error) {
        res.status(500).json({ error: 'Error interno al cambiar estado', detalles: error.message });
    }
};

citasCtrl.getCitasAvanzado = async (req, res) => {
    try {
        const { departamento, estado, fechaInicio, fechaFin } = req.query;
        let filtro = {};

        if (departamento) filtro.departamento = departamento;
        if (estado) filtro.estado = estado;
        if (fechaInicio && fechaFin) {
            filtro.fechaHora = {
                $gte: new Date(fechaInicio),
                $lte: new Date(fechaFin)
            };
        }

        const citas = await Cita.find(filtro)
            .populate('paciente', 'nombreCompleto dui')
            .populate('medico', 'nombre especialidad');

        res.status(200).json(citas);
    } catch (error) {
        res.status(500).json({ error: 'Error al filtrar citas', detalles: error.message });
    }
};

module.exports = citasCtrl;