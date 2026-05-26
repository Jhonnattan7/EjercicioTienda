const creditoController = require("./creditoController");

const creditosActivos = [];
const pagosCreditos = [];
const ESTADOS_CREDITO = ["activo", "en_mora", "pagado", "cancelado"];

exports.creditosActivos = creditosActivos;
exports.pagosCreditos = pagosCreditos;

exports.obtenerCreditos = (req, res) => {
  // La mora se recalcula al consultar.
  creditosActivos.forEach(actualizarMora);
  res.json(creditosActivos);
};

exports.obtenerCreditoPorId = (req, res) => {
  const credito = buscarCredito(req.params.id, res);
  if (!credito) return;

  actualizarMora(credito);
  res.json(credito);
};

exports.crearCredito = (req, res) => {
  if (req.rol !== "analista") {
    return res.status(403).json({ message: 'Solo un "analista" puede crear creditos activos' });
  }

  const { solicitudId, idCliente, montoAprobado, plazoMeses, fechaVencimientoProximoPago } = req.body;
  const solicitud = solicitudId
    ? creditoController.solicitudes.find(s => s.id === Number(solicitudId))
    : null;

  // Si viene de una solicitud, debe estar aprobada y no duplicarse como credito.
  if (solicitudId && !solicitud) {
    return res.status(404).json({ message: "Solicitud no encontrada" });
  }
  if (solicitud && solicitud.estado !== "aprobada") {
    return res.status(422).json({ message: "Solo se puede crear un credito activo desde una solicitud aprobada" });
  }
  if (solicitudId && creditosActivos.find(c => c.solicitudId === Number(solicitudId))) {
    return res.status(409).json({ message: "Ya existe un credito activo para esta solicitud" });
  }

  const clienteFinal = solicitud ? solicitud.idCliente : Number(idCliente);
  const montoFinal = Number(montoAprobado || (solicitud && solicitud.montoSolicitado));
  const plazoFinal = Number(plazoMeses || (solicitud && solicitud.plazoMeses));
  const vencimiento = new Date(fechaVencimientoProximoPago);

  if (!clienteFinal) {
    return res.status(400).json({ message: "idCliente es obligatorio si no se envia solicitudId" });
  }
  if (!Number.isFinite(montoFinal) || montoFinal <= 0) {
    return res.status(400).json({ message: "montoAprobado debe ser mayor a 0" });
  }
  if (!Number.isInteger(plazoFinal) || plazoFinal <= 0) {
    return res.status(400).json({ message: "plazoMeses debe ser un entero mayor a 0" });
  }
  if (!fechaVencimientoProximoPago || Number.isNaN(vencimiento.getTime())) {
    return res.status(400).json({ message: "fechaVencimientoProximoPago debe ser una fecha valida" });
  }

  const credito = {
    id: Date.now(),
    solicitudId: solicitud ? solicitud.id : null,
    idCliente: clienteFinal,
    montoAprobado: montoFinal,
    saldoPendiente: montoFinal,
    plazoMeses: plazoFinal,
    estado: "activo",
    fechaVencimientoProximoPago: vencimiento.toISOString(),
    fechaCreacion: new Date().toISOString(),
    fechaUltimoPago: null,
  };

  actualizarMora(credito);
  creditosActivos.push(credito);

  res.status(201).json({ message: "Credito activo creado", credito });
};

exports.actualizarCredito = (req, res) => {
  if (req.rol !== "analista") {
    return res.status(403).json({ message: 'Solo un "analista" puede actualizar creditos activos' });
  }

  const credito = buscarCredito(req.params.id, res);
  if (!credito) return;

  const { fechaVencimientoProximoPago, estado } = req.body;

  if (estado) {
    if (!ESTADOS_CREDITO.includes(estado)) {
      return res.status(400).json({ message: `estado debe ser uno de: ${ESTADOS_CREDITO.join(", ")}` });
    }
    if (credito.estado === "pagado" && estado !== "pagado") {
      return res.status(422).json({ message: "No se puede cambiar el estado de un credito pagado" });
    }
    credito.estado = estado;
  }

  if (fechaVencimientoProximoPago) {
    const fecha = new Date(fechaVencimientoProximoPago);
    if (Number.isNaN(fecha.getTime())) {
      return res.status(400).json({ message: "fechaVencimientoProximoPago debe ser una fecha valida" });
    }
    credito.fechaVencimientoProximoPago = fecha.toISOString();
  }

  actualizarMora(credito);
  res.json({ message: "Credito actualizado", credito });
};

exports.cancelarCredito = (req, res) => {
  if (req.rol !== "analista") {
    return res.status(403).json({ message: 'Solo un "analista" puede cancelar creditos activos' });
  }

  const credito = buscarCredito(req.params.id, res);
  if (!credito) return;

  if (credito.estado === "pagado") {
    return res.status(422).json({ message: "No se puede cancelar un credito pagado" });
  }

  credito.estado = "cancelado";
  res.json({ message: "Credito cancelado", credito });
};

exports.registrarPago = (req, res) => {
  const credito = buscarCredito(req.params.id, res);
  if (!credito) return;

  actualizarMora(credito);

  const errorAutorizacion = validarPagoPorRol(req, credito);
  if (errorAutorizacion) return res.status(errorAutorizacion.status).json({ message: errorAutorizacion.message });

  const { monto, transaccionId } = req.body;
  const montoPago = Number(monto);

  // transaccionId evita registrar dos veces el mismo pago por error de red o doble envio.
  if (!transaccionId) {
    return res.status(400).json({ message: "transaccionId es obligatorio para evitar pagos duplicados" });
  }
  if (pagosCreditos.find(p => p.transaccionId === transaccionId)) {
    return res.status(409).json({ message: "Ya existe un pago registrado con este transaccionId" });
  }
  if (!["activo", "en_mora"].includes(credito.estado)) {
    return res.status(422).json({ message: `No se pueden registrar pagos para creditos en estado "${credito.estado}"` });
  }
  if (!Number.isFinite(montoPago) || montoPago <= 0) {
    return res.status(400).json({ message: "El monto del pago debe ser mayor a 0" });
  }
  if (montoPago > credito.saldoPendiente) {
    return res.status(422).json({ message: "El pago no puede ser mayor al saldo pendiente" });
  }

  const pago = {
    id: Date.now() + pagosCreditos.length,
    creditoId: credito.id,
    idCliente: credito.idCliente,
    monto: montoPago,
    transaccionId,
    fecha: new Date().toISOString(),
  };

  pagosCreditos.push(pago);
  credito.saldoPendiente = Number((credito.saldoPendiente - montoPago).toFixed(2));
  credito.fechaUltimoPago = pago.fecha;
  credito.estado = credito.saldoPendiente === 0 ? "pagado" : "activo";
  actualizarMora(credito);

  res.status(201).json({ message: "Pago registrado", pago, credito });
};

exports.obtenerPagos = (req, res) => {
  const credito = buscarCredito(req.params.id, res);
  if (!credito) return;

  res.json(pagosCreditos.filter(p => p.creditoId === credito.id));
};

function buscarCredito(id, res) {
  const credito = creditosActivos.find(c => c.id === Number(id));

  if (!credito) {
    res.status(404).json({ message: "Credito activo no encontrado" });
    return null;
  }

  return credito;
}

function actualizarMora(credito) {
  const vencimiento = new Date(credito.fechaVencimientoProximoPago);

  // vencido y con saldo pendiente pasa a mora.
  if (
    credito.estado === "activo" &&
    credito.saldoPendiente > 0 &&
    vencimiento < new Date()
  ) {
    credito.estado = "en_mora";
  }

  return credito;
}

function validarPagoPorRol(req, credito) {
  if (req.rol === "analista") return null;

  if (req.rol !== "cliente") {
    return { status: 403, message: 'Solo un "cliente" o "analista" puede registrar pagos' };
  }

  const clienteIdHeader = req.headers["x-cliente-id"];
  if (!clienteIdHeader) {
    return { status: 400, message: 'Header "x-cliente-id" requerido para validar titularidad' };
  }
  if (Number(clienteIdHeader) !== credito.idCliente) {
    return { status: 403, message: "El cliente solo puede pagar sus propios creditos" };
  }

  return null;
}
