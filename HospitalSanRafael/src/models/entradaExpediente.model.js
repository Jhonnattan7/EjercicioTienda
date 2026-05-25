// Modelo de Entrada de Expediente Clínico
// id, cita asociada, diagnóstico, medicamentos, indicaciones, próxima cita sugerida, médico que atiende
const { Schema, model } = require('mongoose');

const EntradaExpedienteSchema = new Schema({
    pacienteId: { type: Schema.Types.ObjectId, ref: 'Paciente', required: true },
    medicoId: { type: Schema.Types.ObjectId, ref: 'Medico', required: true },
    fecha: { type: Date, default: Date.now },
    diagnostico: { type: String, required: true },
    tratamiento: { type: String, required: true },
    observaciones: { type: String }
}, { timestamps: true, versionKey: false });

module.exports = model('EntradaExpediente', EntradaExpedienteSchema);