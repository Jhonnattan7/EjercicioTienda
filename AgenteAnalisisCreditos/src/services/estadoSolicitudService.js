const auditoriaService = require("./auditoriaService");

// Flujo base de solicitudes de credito.
// Se mantiene alineado con la logica original del controller.
const FLUJO = {
  en_borrador: { siguiente: "enviada", actor: "cliente" },
  en_revision: { siguiente: null, actor: "analista" },
};

const ESTADOS_SOLICITUD = [
  "en_borrador",
  "enviada",
  "en_analisis",
  "en_revision",
  "aprobada",
  "rechazada",
];

function validar(estadoActual, actorQueEjecuta) {
  if (["aprobada", "rechazada"].includes(estadoActual)) {
    return `La solicitud ya esta "${estadoActual}"`;
  }

  const regla = FLUJO[estadoActual];

  if (!regla) {
    return `El estado "${estadoActual}" no permite acciones manuales`;
  }

  if (regla.actor !== actorQueEjecuta) {
    return `Solo un "${regla.actor}" puede hacer esa eaccion`;
  }

  return null;
}

function transicion(solicitud, nuevoEstado, actor = "sistema", accion = "cambio_estado", detalle = null) {
  const estadoAnterior = solicitud.estado;
  solicitud.estado = nuevoEstado;

  auditoriaService.registrarCambio({
    solicitudId: solicitud.id,
    estadoAnterior,
    estadoNuevo: nuevoEstado,
    actor,
    accion,
    detalle,
  });
}

// Valida una transicion con la logica base del proyecto.
function cambiarEstado(solicitud, nuevoEstado, actor, accion, detalle) {
  if (!solicitud) return "Solicitud no encontrada";
  if (!ESTADOS_SOLICITUD.includes(nuevoEstado)) {
    return `Estado destino invalido: "${nuevoEstado}"`;
  }

  const error = validar(solicitud.estado, actor);
  if (error) return error;

  if (nuevoEstado !== FLUJO[solicitud.estado].siguiente && !['aprobada', 'rechazada'].includes(nuevoEstado)) {
    return `Transicion invalida: "${actor}" no puede cambiar de "${solicitud.estado}" a "${nuevoEstado}"`;
  }

  transicion(solicitud, nuevoEstado, actor, accion, detalle);

  return null;
}

module.exports = {
  FLUJO,
  ESTADOS_SOLICITUD,
  validar,
  transicion,
  cambiarEstado,
};
