
const entradasExpediente = [
    {
        id: 1,
        pacienteId: 1, 
        citaAsociada: 1, 
        fecha: "2026-05-10T10:00:00Z", 
        diagnostico: "Presión arterial alta",
        medicamentos: ["Enalapril 20mg"],
        indicaciones: "Tomar 1 pastilla al día. Reducir consumo de sal.",
        proximaCitaSugerida: {
            dia: "Miércoles",
            fecha: "2026-06-10",
            horaInicio: "09:00",
            horaFin: "09:30" 
        },
        medicoQueAtiende: 1 
    },
    {
        id: 2,
        pacienteId: 1, 
        citaAsociada: 2,
        fecha: "2026-05-18T14:30:00Z",
        diagnostico: "Migraña severa",
        medicamentos: ["Ibuprofeno 400mg"],
        indicaciones: "Descanso en lugar oscuro, tomar medicamento en caso de dolor agudo.",
        proximaCitaSugerida: {
            dia: "Lunes",
            fecha: "2026-05-25",
            horaInicio: "14:00",
            horaFin: "14:45"
        },
        medicoQueAtiende: 3 
    }
];

module.exports = {
    entradasExpediente
};
