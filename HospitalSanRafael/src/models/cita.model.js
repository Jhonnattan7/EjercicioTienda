// Modelo de Cita
// id, paciente, médico, fecha y hora, motivo, estado, departamento
const { Schema, model } = require('mongoose');

const CitaSchema = new Schema({
    paciente: { type: Schema.Types.ObjectId, ref: 'Paciente', required: true },
    medico: { type: Schema.Types.ObjectId, ref: 'Medico', required: true },
    fechaHora: { type: Date, required: true },
    motivo: { type: String, required: true },
    estado: {
        type: String,
        enum: ['programada', 'en curso', 'completada', 'cancelada', 're-programada'],
        default: 'programada'
    },
    departamento: { type: String, required: true },
    justificacionCancelacion: { type: String }
}, { timestamps: true, versionKey: false });

module.exports = model('Cita', CitaSchema);