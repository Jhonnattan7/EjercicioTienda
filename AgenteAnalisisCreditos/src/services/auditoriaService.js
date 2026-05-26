const auditoriaSolicitudes = [];

// se agregan eventos, no se editan ni eliminan.
function registrarCambio({ solicitudId, estadoAnterior, estadoNuevo, actor, accion, detalle }) {
  if (!solicitudId || !estadoNuevo || !actor || !accion) {
    throw new Error("Auditoria incompleta: solicitudId, estadoNuevo, actor y accion son obligatorios");
  }

  const registro = {
    id: Date.now() + auditoriaSolicitudes.length,
    solicitudId,
    estadoAnterior: estadoAnterior || null,
    estadoNuevo,
    actor,
    accion,
    detalle: detalle || null,
    fecha: new Date().toISOString(),
  };

  auditoriaSolicitudes.push(registro);
  return registro;
}

function obtenerPorSolicitud(solicitudId) {
  return auditoriaSolicitudes.filter(a => a.solicitudId === Number(solicitudId));
}

module.exports = {
  auditoriaSolicitudes,
  registrarCambio,
  obtenerPorSolicitud,
};
