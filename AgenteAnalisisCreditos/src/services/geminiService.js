const { GoogleGenerativeAI } = require('@google/generative-ai');

const MODELO_ANALISIS = 'gemini-2.5-flash';
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: MODELO_ANALISIS });

exports.MODELO_ANALISIS = MODELO_ANALISIS;

exports.analizarCredito = async (cliente, documentos, solicitud) => {
    const prompt = `
Eres un agente experto en análisis de riesgo crediticio para una institución financiera.
Debes analizar la solicitud de crédito del siguiente cliente y emitir una decisión fundamentada.

## DATOS DEL CLIENTE
- Nombre: ${cliente.nombre}
- Edad: ${cliente.edad} años
- Ocupación: ${cliente.ocupacion}
- Lugar de trabajo: ${cliente.lugarTrabajo}
- Salario mensual: $${cliente.salarioMensual}

## DOCUMENTOS FINANCIEROS
${JSON.stringify(documentos, null, 2)}

## SOLICITUD DE CRÉDITO
- Monto solicitado: $${solicitud.montoSolicitado}
- Plazo: ${solicitud.plazoMeses} meses
- Propósito: ${solicitud.proposito}

## INSTRUCCIONES DE RESPUESTA
Responde ÚNICAMENTE con un objeto JSON válido, sin markdown ni texto adicional, con esta estructura exacta:
{
  "puntajeCrediticio(score)": <entero del 0 al 100, donde 100 es el perfil más sólido>,
  "confianza": <entero del 0 al 100 según qué tan completa es la información y una breve explicacion de porque ese puntaje>,
  "variablesUtilizadas": ["<variable: valor — observación breve>", "..."],
  "recomendacion": "<párrafo único con el perfil del cliente y sugerencia para el analista, Se breve pero con importancia. Si no se proporciona un documento de similar a historialCrediticio breve, mencionar que es recomendable presentarlo.>",
  "versionModelo": "${MODELO_ANALISIS}"
}
`;

    const result = await model.generateContent(prompt);
    const text = result.response.text();
    const clean = text.replace(/```json|```/g, '').trim();
    return JSON.parse(clean);
};
