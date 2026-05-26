const { medicos } = require('../models/medico.model');

const obtenerMedicos = (req, res) => {
    const { especialidad, horario, estado } = req.query;
    let medicosFiltrados = [...medicos];
    
    if (especialidad) {
        medicosFiltrados = medicosFiltrados.filter(
            m => m.especialidad.toLowerCase() === especialidad.toLowerCase()
        );
    }

    if (estado) {
        medicosFiltrados = medicosFiltrados.filter(
            m => m.estado.toLowerCase() === estado.toLowerCase()
        );
    }

    if (horario) {
        medicosFiltrados = medicosFiltrados.filter(m =>
            Array.isArray(m.horarioAtencion) && m.horarioAtencion.some(
                h => h.dia.toLowerCase() === horario.toLowerCase()
            )
        );
    }

    res.json(medicosFiltrados);
};

const obtenerMedicoPorId = (req, res) => {
    const medicoId = Number.parseInt(req.params.id, 10);
    if (Number.isNaN(medicoId)) {
        return res.status(400).json({ error: "ID de médico inválido." });
    }
    const medico = medicos.find(m => m.id === medicoId);

    if (!medico) {
        return res.status(404).json({ error: "Médico no encontrado." });
    }

    res.json(medico);
};

const crearMedico = (req, res) => {
    const { nombre, especialidad, departamento, horarioAtencion, estado } = req.body;
    
    
    if(!nombre || !especialidad){
         return res.status(400).json({ error: "Faltan datos obligatorios (nombre o especialidad)." });
    }

    const nuevoId = medicos.length > 0 ? medicos[medicos.length - 1].id + 1 : 1;

    const nuevoMedico = {
        id: nuevoId,
        nombre,
        especialidad,
        departamento,
        horarioAtencion: horarioAtencion || [], 
        estado: estado || 'activo' 
    };

    medicos.push(nuevoMedico);
    return res.status(201).json(nuevoMedico);
};

const actualizarMedico = (req, res) => {
    const medicoId = Number.parseInt(req.params.id, 10);
    if (Number.isNaN(medicoId)) {
        return res.status(400).json({ error: "ID de médico inválido." });
    }
    const index = medicos.findIndex(m => m.id === medicoId);

    if (index === -1) {
        return res.status(404).json({ error: "Médico no encontrado para actualizar." });
    }

    const { id, ...dataActualizada } = req.body;

    if (
        Object.prototype.hasOwnProperty.call(dataActualizada, 'horarioAtencion') &&
        dataActualizada.horarioAtencion !== undefined &&
        !Array.isArray(dataActualizada.horarioAtencion)
    ) {
        return res.status(400).json({ error: "horarioAtencion debe ser un arreglo." });
    }

    medicos[index] = { ...medicos[index], ...dataActualizada };

    res.json({ mensaje: "Médico actualizado exitosamente", medico: medicos[index] });
};

const eliminarMedico = (req, res) => {
    const medicoId = Number.parseInt(req.params.id, 10);
    if (Number.isNaN(medicoId)) {
        return res.status(400).json({ error: "ID de médico inválido." });
    }
    const index = medicos.findIndex(m => m.id === medicoId);

    if (index === -1) {
        return res.status(404).json({ error: "Médico no encontrado para borrar." });
    }

    medicos.splice(index, 1);
    
    res.json({ mensaje: `El médico con ID ${medicoId} fue eliminado del sistema.` });
};

module.exports = {
    obtenerMedicos,
    obtenerMedicoPorId,
    crearMedico,
    actualizarMedico,
    eliminarMedico
};


