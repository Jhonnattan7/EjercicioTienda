const analisisSolicitudes = [];

// Cada ejecucion del agente genera una version nueva del analisis.
function registrarAnalisis({ solicitudId, tipo, resultado, error, modelo }) {
  if (!solicitudId || !tipo) {
    throw new Error("Analisis incompleto: solicitudId y tipo son obligatorios");
  }

  const version = analisisSolicitudes.filter(a => a.solicitudId === Number(solicitudId)).length + 1;
  // Se guarda una copia para evitar modificar analisis anteriores por referencia.
  const copiaResultado = resultado ? JSON.parse(JSON.stringify(resultado)) : null;

  const analisis = {
    id: Date.now() + analisisSolicitudes.length,
    solicitudId: Number(solicitudId),
    version,
    tipo,
    modelo: modelo || "gemini-2.5-flash",
    score: obtenerScore(copiaResultado),
    confianza: copiaResultado ? copiaResultado.confianza || null : null,
    variablesUtilizadas: copiaResultado ? copiaResultado.variablesUtilizadas || [] : [],
    recomendacion: copiaResultado ? copiaResultado.recomendacion || null : null,
    resultado: copiaResultado,
    error: error || null,
    fecha: new Date().toISOString(),
  };

  analisisSolicitudes.push(analisis);
  return analisis;
}

function obtenerPorSolicitud(solicitudId) {
  return analisisSolicitudes.filter(a => a.solicitudId === Number(solicitudId));
}

function obtenerUltimoAnalisis(solicitudId) {
  return obtenerPorSolicitud(solicitudId).sort((a, b) => b.version - a.version)[0] || null;
}

function obtenerScore(resultado) {
  if (!resultado) return null;
  // Se aceptan nombres nuevos y el nombre original que devuelve el prompt actual.
  return resultado.score ?? resultado.puntajeCrediticio ?? resultado["puntajeCrediticio(score)"] ?? null;
}

module.exports = {
  analisisSolicitudes,
  registrarAnalisis,
  obtenerPorSolicitud,
  obtenerUltimoAnalisis,
  obtenerScore,
};
