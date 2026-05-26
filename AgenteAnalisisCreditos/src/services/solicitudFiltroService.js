const { solicitudes } = require("../controllers/creditoController");
const auditoriaService = require("./auditoriaService");
const analisisHistorialService = require("./analisisHistorialService");

function filtrarSolicitudes(query) {
  const page = Number(query.page || 1);
  const limit = Number(query.limit || 10);
  const order = query.order || "asc";
  const sortBy = query.sortBy || "id";
  const estados = ["en_borrador", "enviada", "en_analisis", "en_revision", "requiere_informacion", "informacion_actualizada", "aprobada", "rechazada"];
  const sortPermitidos = ["id", "estado", "montoSolicitado", "plazoMeses", "score"];

  if (!Number.isInteger(page) || page <= 0) return { error: "page debe ser un entero mayor a 0" };
  if (!Number.isInteger(limit) || limit <= 0 || limit > 50) return { error: "limit debe ser un entero entre 1 y 50" };
  if (!["asc", "desc"].includes(order)) return { error: "order debe ser \"asc\" o \"desc\"" };
  if (!sortPermitidos.includes(sortBy)) return { error: `sortBy debe ser uno de: ${sortPermitidos.join(", ")}` };
  if (query.estado && !estados.includes(query.estado)) return { error: `estado invalido: ${query.estado}` };

  const montoMin = convertirNumero(query.montoMin, "montoMin");
  const montoMax = convertirNumero(query.montoMax, "montoMax");
  const scoreMin = convertirNumero(query.scoreMin, "scoreMin");
  const scoreMax = convertirNumero(query.scoreMax, "scoreMax");

  for (const valor of [montoMin, montoMax, scoreMin, scoreMax]) {
    if (valor.error) return { error: valor.error };
  }
  if (montoMin.valor !== null && montoMax.valor !== null && montoMin.valor > montoMax.valor) {
    return { error: "montoMin no puede ser mayor que montoMax" };
  }
  if (scoreMin.valor !== null && scoreMax.valor !== null && scoreMin.valor > scoreMax.valor) {
    return { error: "scoreMin no puede ser mayor que scoreMax" };
  }

  const fechaDesde = convertirFecha(query.fechaDesde, "fechaDesde");
  const fechaHasta = convertirFecha(query.fechaHasta, "fechaHasta");
  if (fechaDesde.error) return { error: fechaDesde.error };
  if (fechaHasta.error) return { error: fechaHasta.error };
  if (fechaDesde.valor && fechaHasta.valor && fechaDesde.valor > fechaHasta.valor) {
    return { error: "fechaDesde no puede ser mayor que fechaHasta" };
  }

  let data = solicitudes.map(s => ({
    ...s,
    score: obtenerScoreSolicitud(s.id),
    fechaCreacion: obtenerFechaCreacionSolicitud(s.id),
  }));

  data = data.filter(s => {
    if (query.estado && s.estado !== query.estado) return false;
    if (montoMin.valor !== null && Number(s.montoSolicitado) < montoMin.valor) return false;
    if (montoMax.valor !== null && Number(s.montoSolicitado) > montoMax.valor) return false;
    if (scoreMin.valor !== null && (s.score === null || s.score < scoreMin.valor)) return false;
    if (scoreMax.valor !== null && (s.score === null || s.score > scoreMax.valor)) return false;
    if (query.analistaId && (!s.revisionHumana || String(s.revisionHumana.analista) !== String(query.analistaId))) return false;
    if (fechaDesde.valor && s.fechaCreacion && new Date(s.fechaCreacion) < fechaDesde.valor) return false;
    if (fechaHasta.valor && s.fechaCreacion && new Date(s.fechaCreacion) > fechaHasta.valor) return false;
    return true;
  });

  data.sort((a, b) => {
    const valorA = a[sortBy];
    const valorB = b[sortBy];
    if (valorA === valorB) return 0;
    if (valorA === null || valorA === undefined) return 1;
    if (valorB === null || valorB === undefined) return -1;
    return valorA > valorB ? (order === "asc" ? 1 : -1) : (order === "asc" ? -1 : 1);
  });

  const total = data.length;
  const inicio = (page - 1) * limit;

  return {
    data: data.slice(inicio, inicio + limit),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

function convertirNumero(valor, nombre) {
  if (valor === undefined) return { valor: null };
  const numero = Number(valor);
  if (!Number.isFinite(numero)) return { error: `${nombre} debe ser numerico` };
  return { valor: numero };
}

function convertirFecha(valor, nombre) {
  if (valor === undefined) return { valor: null };
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return { error: `${nombre} debe ser una fecha valida` };
  return { valor: fecha };
}

function obtenerScoreSolicitud(solicitudId) {
  const analisis = analisisHistorialService.obtenerUltimoAnalisis(solicitudId);
  return analisis ? analisis.score : null;
}

function obtenerFechaCreacionSolicitud(solicitudId) {
  const registro = auditoriaService.obtenerPorSolicitud(solicitudId).find(a => a.accion === "crear_solicitud");
  return registro ? registro.fecha : null;
}

module.exports = {
  filtrarSolicitudes,
};
