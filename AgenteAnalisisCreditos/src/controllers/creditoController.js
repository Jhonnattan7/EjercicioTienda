const { clientes } = require("./clienteController");
const { documentosFinancieros } = require("./documentosController");
const geminiService = require("../services/geminiService");

const solicitudes = [];
exports.solicitudes = solicitudes;

const auditoriaService = require("../services/auditoriaService");
const analisisHistorialService = require("../services/analisisHistorialService");
const { filtrarSolicitudes } = require("../services/solicitudFiltroService");

const FLUJO = {
  en_borrador: { siguiente: 'enviada', actor: 'cliente'  },
  en_revision: { siguiente: null,      actor: 'analista' },
};

//para cliente
exports.crearSolicitudCredito = (req, res) => {
  if (req.rol !== 'cliente') {
    return res.status(403).json({ message: 'Solo un "cliente" puede crear solicitudes de credito' });
  }

  const { idCliente, montoSolicitado, plazoMeses, proposito } = req.body;
  const clienteId = Number(idCliente);
  const monto = Number(montoSolicitado);
  const plazo = Number(plazoMeses);

  if (!clienteId || !Number.isFinite(monto) || !Number.isFinite(plazo) || !proposito) {
    return res.status(400).json({ message: 'Faltan campos obligatorios' });
  }
  if (!clientes.find(c => c.id === clienteId)) {
    return res.status(404).json({ message: 'Cliente no encontrado' });
  }

  const solicitud = {
    id: Date.now(),
    idCliente: clienteId,
    montoSolicitado: monto,
    plazoMeses: plazo,
    proposito,
    estado: 'en_borrador',
    analisisIA: null, errorIA: null,
    justificacionAnalista: null,
  };

  solicitudes.push(solicitud);

  auditoriaService.registrarCambio({
    solicitudId: solicitud.id,
    estadoAnterior: null,
    estadoNuevo: solicitud.estado,
    actor: 'cliente',
    accion: 'crear_solicitud',
    detalle: 'Solicitud creada',
  });

  res.status(201).json({ message: 'Solicitud creada', solicitud });
};

exports.enviarSolicitud = async (req, res) => {
  if (req.rol !== 'cliente') {
    return res.status(403).json({ message: 'Solo un "cliente" puede enviar solicitudes de credito' });
  }

  const solicitud = buscar(req.params.id, res);
  if (!solicitud) return;

  const err = validar(solicitud.estado, req.rol);
  if (err) return res.status(422).json({ message: err });

  const documentos = documentosFinancieros.filter(d => d.clienteId === solicitud.idCliente);
  if (documentos.length === 0) {
    return res.status(404).json({ message: 'El cliente no tiene documentos financieros registrados' });
  }

  // en_borrador a enviada
  // agregue nuevos parametros para auditoria
  transicion(solicitud, 'enviada', req.rol, 'enviar_solicitud', 'Solicitud enviada por el cliente');

  // enviada a en_analisis (automatico por eso no hay un endpoint de transicion para este)
  transicion(solicitud, 'en_analisis', 'agente', 'iniciar_analisis', 'El agente inicio el analisis automatico');
  
  try {
    const cliente = clientes.find(c => c.id === solicitud.idCliente);
    console.log(`Gemini esta analizando la solicitud ${solicitud.id}...`);
    
    solicitud.analisisIA = await conTimeout(
      geminiService.analizarCredito(cliente, documentos, solicitud),
      15000,
      'El agente excedio el tiempo maximo de respuesta'
    );
    const analisis = analisisHistorialService.registrarAnalisis({
      solicitudId: solicitud.id,
      tipo: 'analisis_inicial',
      resultado: solicitud.analisisIA,
    });

    solicitud.ultimoAnalisisId = analisis.id;
    console.log(`Gemini completo el analisis de la solicitud`);
  } catch (e) {
    console.error(`Error en solicitud ${solicitud.id}:`, e.message);

    solicitud.errorIA = 'El analisis automático fallo. Se requiere que se revise manualmente';

    const analisis = analisisHistorialService.registrarAnalisis({
      solicitudId: solicitud.id,
      tipo: 'analisis_inicial',
      resultado: null,
      error: e.message,
    });

    solicitud.ultimoAnalisisId = analisis.id;
  }

  // en_analisis a en_revision (automatico por eso no hay un endpoint de transicion)
  transicion(solicitud, 'en_revision', 'agente', 'finalizar_analisis', 'Solicitud lista para revision del analista');
  console.log(` Solicitud lista para revisión del analista.`);

  res.json({ message: 'Solicitud enviada. El agente terminó el analisis automatico y la dejo en revision.', solicitud });
};

//para analista
exports.decidirSolicitud = (req, res) => {
  if (req.rol !== 'analista') {
    return res.status(403).json({ message: 'Solo un "analista" puede decidir solicitudes de credito' });
  }

  const solicitud = buscar(req.params.id, res);
  if (!solicitud) return;

  const { estado, justificacion } = req.body;

  if (!estado || !justificacion) {
    return res.status(400).json({ message: 'Se requieren "estado" y "justificacion"' });
  }
  if (!['aprobada', 'rechazada'].includes(estado)) {
    return res.status(400).json({ message: 'Estado debe ser "aprobada" o "rechazada"' });
  }

  const err = validar(solicitud.estado, req.rol);
  if (err) return res.status(422).json({ message: err });

  transicion(solicitud, estado, req.rol, 'decision_analista', justificacion);

  solicitud.justificacionAnalista = justificacion;
  solicitud.revisionHumana = {
    analista: req.headers['x-analista-id'] || 'analista',
    decisionFinal: estado,
    justificacion,
    fechaDecision: new Date().toISOString(),
  };

  res.json({ message: `Solicitud ${estado} por el analista.`, solicitud });
};

exports.obtenerSolicitudes = (req, res) => {
  if (Object.keys(req.query).length === 0) {
    return res.json(solicitudes);
  }

  const resultado = filtrarSolicitudes(req.query);
  if (resultado.error) return res.status(400).json({ message: resultado.error });

  res.json(resultado);
};

exports.obtenerSolicitudPorId = (req, res) => {
  const s = buscar(req.params.id, res);
  if (s) res.json(s);
};

function validar(estadoActual, actorQueEjecuta) {
  if (['aprobada', 'rechazada'].includes(estadoActual))
    return `La solicitud ya esta "${estadoActual}"`;
  
  const regla = FLUJO[estadoActual];
  
  if (!regla)
    return `El estado "${estadoActual}" no permite acciones manuales`;
  
  if (regla.actor !== actorQueEjecuta)
    return `Solo un "${regla.actor}" puede hacer esa eaccion`;

  return null;
}

function transicion(solicitud, nuevoEstado, actor = 'sistema', accion = 'cambio_estado', detalle = null) {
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

function buscar(paramId, res) {
  const s = solicitudes.find(s => s.id === Number(paramId));
  
  if (!s) res.status(404).json({ message: 'Solicitud no encontrada' });
  
  return s || null;
}
// por si gemini se demora o falla
function conTimeout(promesa, ms, mensaje) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(mensaje)), ms);
  });

  return Promise.race([promesa, timeout]).finally(() => clearTimeout(timer));
}

function now() { return new Date().toISOString(); }