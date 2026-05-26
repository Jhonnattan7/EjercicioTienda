const { clientes } = require("./clienteController");
const { documentosFinancieros } = require("./documentosController");
const creditoController = require("./creditoController");
const geminiService = require("../services/geminiService");
const analisisHistorialService = require("../services/analisisHistorialService");

exports.solicitarInformacion = (req, res) => {
  const solicitud = buscarSolicitud(req.params.id, res);
  if (!solicitud) return;

  if (req.rol !== "analista") {
    return res.status(403).json({ message: 'Solo un "analista" puede solicitar informacion adicional' });
  }

  const { justificacion, camposSolicitados = [], documentosSolicitados = [], analistaId } = req.body;

  if (!justificacion) {
    return res.status(400).json({ message: "La justificacion es obligatoria" });
  }
  if (!Array.isArray(camposSolicitados) || !Array.isArray(documentosSolicitados)) {
    return res.status(400).json({ message: "camposSolicitados y documentosSolicitados deben ser arreglos" });
  }
  if (camposSolicitados.length === 0 && documentosSolicitados.length === 0) {
    return res.status(400).json({ message: "Debe solicitar al menos un campo o documento adicional" });
  }

  // La revision humana se guarda separada del analisis del agente.
  solicitud.reanalisisEstado = "requiere_informacion";
  solicitud.informacionSolicitada = {
    campos: camposSolicitados,
    documentos: documentosSolicitados,
    justificacion,
    analistaId: analistaId || null,
    fechaSolicitud: new Date().toISOString(),
    fechaCompletada: null,
  };

  solicitud.revisionHumana = {
    analista: analistaId || req.headers["x-analista-id"] || "analista",
    decisionFinal: null,
    justificacion,
    documentosAdicionalesSolicitados: documentosSolicitados,
    fechaDecision: null,
  };

  res.json({ message: "Informacion adicional solicitada al cliente", solicitud });
};

exports.completarInformacion = (req, res) => {
  const solicitud = buscarSolicitud(req.params.id, res);
  if (!solicitud) return;

  if (req.rol !== "cliente") {
    return res.status(403).json({ message: 'Solo un "cliente" puede completar informacion solicitada' });
  }

  const clienteIdHeader = req.headers["x-cliente-id"];
  // Como no hay login real, se simula titularidad con el header x-cliente-id.
  if (!clienteIdHeader) {
    return res.status(400).json({ message: 'Header "x-cliente-id" requerido para validar titularidad' });
  }
  if (Number(clienteIdHeader) !== solicitud.idCliente) {
    return res.status(403).json({ message: "El cliente solo puede actualizar sus propias solicitudes" });
  }

  const { camposActualizados = {}, documentosActualizados = {} } = req.body;
  const faltantes = validarInformacionSolicitada(solicitud, camposActualizados, documentosActualizados);

  if (faltantes.length > 0) {
    return res.status(400).json({
      message: "Faltan campos o documentos solicitados por el analista",
      faltantes,
    });
  }

  const cliente = clientes.find(c => c.id === solicitud.idCliente);
  const documentos = documentosFinancieros.filter(d => d.clienteId === solicitud.idCliente);

  // Se actualizan los datos simulados del cliente y sus documentos financieros.
  Object.assign(cliente, camposActualizados);

  const documentoBase = documentos[documentos.length - 1] || { clienteId: solicitud.idCliente };
  documentosFinancieros.push({
    ...documentoBase,
    id: Date.now(),
    clienteId: solicitud.idCliente,
    ...documentosActualizados,
  });

  solicitud.actualizacionCliente = {
    camposActualizados,
    documentosActualizados,
    fecha: new Date().toISOString(),
  };

  if (solicitud.informacionSolicitada) {
    solicitud.informacionSolicitada.fechaCompletada = new Date().toISOString();
  }

  solicitud.reanalisisEstado = "informacion_actualizada";

  res.json({ message: "Informacion actualizada. El agente ya puede ejecutar re-analisis.", solicitud });
};

exports.reanalizarSolicitud = async (req, res) => {
  const solicitud = buscarSolicitud(req.params.id, res);
  if (!solicitud) return;

  if (req.rol !== "agente") {
    return res.status(403).json({ message: 'Solo un "agente" puede ejecutar el re-analisis' });
  }

  const documentos = documentosFinancieros.filter(d => d.clienteId === solicitud.idCliente);
  if (documentos.length === 0) {
    return res.status(404).json({ message: "El cliente no tiene documentos financieros registrados" });
  }

  solicitud.reanalisisEstado = "en_analisis";

  try {
    const cliente = clientes.find(c => c.id === solicitud.idCliente);
    // El timeout evita que la solicitud quede esperando indefinidamente al agente.
    solicitud.analisisIA = await conTimeout(
      geminiService.analizarCredito(cliente, documentos, solicitud),
      15000,
      "El agente excedio el tiempo maximo de respuesta"
    );

    const analisis = analisisHistorialService.registrarAnalisis({
      solicitudId: solicitud.id,
      tipo: "reanalisis",
      resultado: solicitud.analisisIA,
    });

    solicitud.ultimoAnalisisId = analisis.id;
    solicitud.errorIA = null;
  } catch (e) {
    const analisis = analisisHistorialService.registrarAnalisis({
      solicitudId: solicitud.id,
      tipo: "reanalisis",
      resultado: null,
      error: e.message,
    });

    solicitud.ultimoAnalisisId = analisis.id;
    solicitud.errorIA = `El re-analisis automatico fallo: ${e.message}. Se requiere revision manual.`;
  }

  solicitud.reanalisisEstado = "en_revision";

  res.json({ message: "Re-analisis completado. La solicitud vuelve a revision humana.", solicitud });
};

function buscarSolicitud(id, res) {
  const solicitud = creditoController.solicitudes.find(s => s.id === Number(id));

  if (!solicitud) {
    res.status(404).json({ message: "Solicitud no encontrada" });
    return null;
  }

  return solicitud;
}

function validarInformacionSolicitada(solicitud, camposActualizados, documentosActualizados) {
  const faltantes = [];
  const informacion = solicitud.informacionSolicitada;

  if (!informacion) {
    return ["informacionSolicitada"];
  }

  informacion.campos.forEach(campo => {
    if (estaVacio(camposActualizados[campo])) faltantes.push(`campo:${campo}`);
  });

  informacion.documentos.forEach(documento => {
    if (estaVacio(documentosActualizados[documento])) faltantes.push(`documento:${documento}`);
  });

  return faltantes;
}

function estaVacio(valor) {
  if (valor === undefined || valor === null) return true;
  if (typeof valor === "string" && valor.trim() === "") return true;
  if (Array.isArray(valor) && valor.length === 0) return true;
  if (typeof valor === "object" && Object.keys(valor).length === 0) return true;
  return false;
}

function conTimeout(promesa, ms, mensaje) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(mensaje)), ms);
  });

  return Promise.race([promesa, timeout]).finally(() => clearTimeout(timer));
}
