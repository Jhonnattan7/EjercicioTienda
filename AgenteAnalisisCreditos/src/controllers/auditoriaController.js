const creditoController = require("./creditoController");
const auditoriaService = require("../services/auditoriaService");
const analisisHistorialService = require("../services/analisisHistorialService");

exports.obtenerAuditoriaSolicitud = (req, res) => {
  const solicitud = buscarSolicitud(req.params.id, res);
  if (!solicitud) return;

  res.json({
    solicitudId: solicitud.id,
    historial: auditoriaService.obtenerPorSolicitud(solicitud.id),
  });
};

exports.obtenerAnalisisSolicitud = (req, res) => {
  const solicitud = buscarSolicitud(req.params.id, res);
  if (!solicitud) return;

  res.json({
    solicitudId: solicitud.id,
    analisis: analisisHistorialService.obtenerPorSolicitud(solicitud.id),
  });
};

function buscarSolicitud(id, res) {
  const solicitud = creditoController.solicitudes.find(s => s.id === Number(id));

  if (!solicitud) {
    res.status(404).json({ message: "Solicitud no encontrada" });
    return null;
  }

  return solicitud;
}
