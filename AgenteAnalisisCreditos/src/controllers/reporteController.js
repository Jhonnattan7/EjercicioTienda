const creditoController = require("./creditoController");
const auditoriaService = require("../services/auditoriaService");
const analisisHistorialService = require("../services/analisisHistorialService");

exports.obtenerReporteCreditos = (req, res) => {
  if (req.rol !== "analista") {
    return res.status(403).json({ message: 'Solo un "analista" puede consultar reportes' });
  }

  const fechas = validarFechas(req.query.fechaInicio, req.query.fechaFin);
  if (fechas.error) return res.status(400).json({ message: fechas.error });

  // Los reportes trabajan con datos agregados, por eso viven fuera de /solicitudes.
  const solicitudes = creditoController.solicitudes.filter(s => estaDentroDelRango(s, fechas.fechaInicio, fechas.fechaFin));

  res.json({
    totalSolicitudes: solicitudes.length,
    tasaAprobacionPorScore: calcularTasaAprobacionPorScore(solicitudes),
    tiempoPromedioResolucionHoras: calcularTiempoPromedioResolucion(solicitudes),
    distribucionMontos: calcularDistribucionMontos(solicitudes),
  });
};

function calcularTasaAprobacionPorScore(solicitudes) {
  // Rangos simples para comparar aprobacion contra el score del ultimo analisis.
  const rangos = [
    { rango: "0-39", min: 0, max: 39, aprobadas: 0, rechazadas: 0 },
    { rango: "40-69", min: 40, max: 69, aprobadas: 0, rechazadas: 0 },
    { rango: "70-100", min: 70, max: 100, aprobadas: 0, rechazadas: 0 },
  ];

  solicitudes.forEach(solicitud => {
    if (!["aprobada", "rechazada"].includes(solicitud.estado)) return;

    const analisis = analisisHistorialService.obtenerUltimoAnalisis(solicitud.id);
    if (!analisis || analisis.score === null) return;

    const rango = rangos.find(r => analisis.score >= r.min && analisis.score <= r.max);
    if (!rango) return;

    if (solicitud.estado === "aprobada") rango.aprobadas += 1;
    if (solicitud.estado === "rechazada") rango.rechazadas += 1;
  });

  return rangos.map(r => {
    const total = r.aprobadas + r.rechazadas;
    return {
      rango: r.rango,
      aprobadas: r.aprobadas,
      rechazadas: r.rechazadas,
      total,
      tasaAprobacion: total > 0 ? Number(((r.aprobadas / total) * 100).toFixed(2)) : 0,
    };
  });
}

function calcularTiempoPromedioResolucion(solicitudes) {
  // Se calcula desde la creacion hasta la decision humana del analista.
  const duraciones = solicitudes
    .map(solicitud => {
      const historial = auditoriaService.obtenerPorSolicitud(solicitud.id);
      const inicio = historial.find(h => h.accion === "crear_solicitud");
      const fin = historial.find(h => h.accion === "decision_analista");

      if (!inicio || !fin) return null;
      return new Date(fin.fecha).getTime() - new Date(inicio.fecha).getTime();
    })
    .filter(ms => ms !== null && ms >= 0);

  if (duraciones.length === 0) return 0;

  const promedioMs = duraciones.reduce((total, ms) => total + ms, 0) / duraciones.length;
  return Number((promedioMs / 1000 / 60 / 60).toFixed(2));
}

function calcularDistribucionMontos(solicitudes) {
  const rangos = [
    { rango: "0-1000", min: 0, max: 1000, cantidad: 0 },
    { rango: "1001-5000", min: 1001, max: 5000, cantidad: 0 },
    { rango: "5001-10000", min: 5001, max: 10000, cantidad: 0 },
    { rango: "10001+", min: 10001, max: Infinity, cantidad: 0 },
  ];

  solicitudes.forEach(solicitud => {
    const monto = Number(solicitud.montoSolicitado);
    const rango = rangos.find(r => monto >= r.min && monto <= r.max);
    if (rango) rango.cantidad += 1;
  });

  return rangos.map(({ rango, cantidad }) => ({ rango, cantidad }));
}

function estaDentroDelRango(solicitud, fechaInicio, fechaFin) {
  if (!fechaInicio && !fechaFin) return true;

  const historial = auditoriaService.obtenerPorSolicitud(solicitud.id);
  const creacion = historial.find(h => h.accion === "crear_solicitud");
  if (!creacion) return true;

  const fecha = new Date(creacion.fecha);
  if (fechaInicio && fecha < fechaInicio) return false;
  if (fechaFin && fecha > fechaFin) return false;
  return true;
}

function validarFechas(fechaInicioValor, fechaFinValor) {
  const ahora = new Date();
  const fechaInicio = fechaInicioValor ? parsearFechaReporte(fechaInicioValor, "inicio") : null;
  let fechaFin = fechaFinValor ? parsearFechaReporte(fechaFinValor, "fin") : ahora;

  if (esFechaSoloDia(fechaFinValor) && esMismaFechaLocal(fechaFin, ahora)) {
    fechaFin = ahora;
  }

  if (fechaInicio && Number.isNaN(fechaInicio.getTime())) {
    return { error: "fechaInicio debe ser una fecha valida" };
  }
  if (fechaFin && Number.isNaN(fechaFin.getTime())) {
    return { error: "fechaFin debe ser una fecha valida" };
  }
  if (fechaInicio && fechaFin && fechaInicio > fechaFin) {
    return { error: "fechaInicio no puede ser mayor que fechaFin" };
  }
  if ((fechaInicio && fechaInicio > ahora) || (fechaFin && fechaFin > ahora)) {
    return { error: "Las fechas del reporte no pueden ser futuras" };
  }

  return { fechaInicio, fechaFin };
}

function parsearFechaReporte(valor, limite) {
  const texto = String(valor).trim();

  if (/^\d{4}-\d{2}-\d{2}$/.test(texto)) {
    const [anio, mes, dia] = texto.split("-").map(Number);
    if (limite === "inicio") {
      return new Date(anio, mes - 1, dia, 0, 0, 0, 0);
    }
    return new Date(anio, mes - 1, dia, 23, 59, 59, 999);
  }

  return new Date(texto);
}

function esFechaSoloDia(valor) {
  return typeof valor === "string" && /^\d{4}-\d{2}-\d{2}$/.test(valor.trim());
}

function esMismaFechaLocal(fechaA, fechaB) {
  return (
    fechaA.getFullYear() === fechaB.getFullYear() &&
    fechaA.getMonth() === fechaB.getMonth() &&
    fechaA.getDate() === fechaB.getDate()
  );
}
