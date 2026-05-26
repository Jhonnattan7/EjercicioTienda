const { clientes } = require("./clienteController");

//se simula el contenido de los documentos financieros de los clientes
//en un escenario real donde se suban archivos, solo se registraria el id, id del cleinte, fecha y el archivo del documento (estadoDeCuenta.pdf por ejemplo)
const documentosFinancieros = [
    {
      clienteId: 1,
      estadoCuenta: {
        banco: "Banco Agrícola",
        tipoCuenta: "Cuenta de ahorro",
        saldoActualDolares: 15420.75,
      },
  
      impuestos: {
        anio: 2025,
        montoPagado: 5200,
      },
  
      historialCrediticio: {
        score: 742,
        deudasActivas: 2,
        montoPendiente: 5800,
      },
    },
  
    {
      clienteId: 2,
      estadoCuenta: {
        banco: "BAC Credomatic",
        tipoCuenta: "Cuenta corriente",
        saldoActualDolares: 8920.4,
      },
  
      impuestos: {
        anio: 2025,
        montoPagado: 3100,
      },
  
      historialCrediticio: {
        score: 689,
        deudasActivas: 1,
        montoPendiente: 2400,
      },
    },
  
    {
      clienteId: 3,
      estadoCuenta: {
        banco: "Davivienda",
        tipoCuenta: "Cuenta de ahorro",
        saldoActualDolares: 45320.99,
      },
  
      impuestos: {
        anio: 2025,
        montoPagado: 14200,
      },
  
      historialCrediticio: {
        score: 801,
        deudasActivas: 3,
        montoPendiente: 12800,
      },
    },
  
    {
      clienteId: 4,
      estadoCuenta: {
        banco: "Banco Cuscatlán",
        tipoCuenta: "Cuenta de ahorro",
        saldoActualDolares: 6210.15,
      },
  
      historialCrediticio: {
        score: 655,
        deudasActivas: 4,
        montoPendiente: 9100,
      },
    },
  ];

exports.documentosFinancieros = documentosFinancieros;

//subir la simulacion de documentos financieros
exports.crearDocumento = (req, res) => {
  const clienteId = Number(req.params.clienteId);

  const cliente = clientes.find(c => c.id === clienteId);

  if (!cliente) {
    return res.status(404).json({ message: "Cliente no encontrado" });
  }

  const nuevo = {id: Date.now(), clienteId, ...req.body};

  documentosFinancieros.push(nuevo);

  res.status(201).json(nuevo);
};

// Obtener todos
exports.obtenerDocumentos = (req, res) => {
  res.json(documentosFinancieros);
};

// Obtener por cliente
exports.obtenerDocumentosPorCliente = (req, res) => {
    const id = Number(req.params.clienteId);
    const cliente = clientes.find(c => c.id === id);

    if (!cliente) {
        return res.status(404).json({message: 'Cliente no encontrado'});
    }

    const docs = documentosFinancieros.filter(d => d.clienteId === id);
    
    res.json({...cliente, documentosFinancieros: docs});
};
