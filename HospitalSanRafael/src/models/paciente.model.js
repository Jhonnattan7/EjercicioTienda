// Modelo de Paciente
// id, DUI/pasaporte, nombre completo, tipo de sangre, alergias, contacto emergencia, seguro médico
const { Schema, model } = require('mongoose');

const PacienteSchema = new Schema({
    dui: { type: String, required: true, unique: true },
    nombreCompleto: { type: String, required: true },
    fechaNacimiento: { type: Date, required: true },
    genero: { type: String, enum: ['Masculino', 'Femenino', 'Otro'] },
    tipoSangre: { type: String, required: true },
    alergias: [String],
    contactoEmergencia: {
        nombre: { type: String, required: true },
        telefono: { type: String, required: true }
    },
    seguroMedico: { type: Boolean, default: false }
}, { timestamps: true, versionKey: false });

module.exports = model('Paciente', PacienteSchema);