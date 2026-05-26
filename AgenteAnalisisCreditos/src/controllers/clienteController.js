const clientes = [
    {
      id: 1,
      nombre: "Carlos Méndez",
      edad: 38,
      email: "carlos.mendez@email.com",
      lugarTrabajo: "Ministerio de Hacienda",
      ocupacion: "Contador",
      salarioMensual: 3500,
    },
  
    {
      id: 2,
      nombre: "Andrea López",
      edad: 29,
      email: "andrea.lopez@email.com",
      lugarTrabajo: "Plataformas digitales",
      ocupacion: "Diseñadora gráfica",
      salarioMensual: 1800,
    },
  
    {
      id: 3,
      nombre: "José Ramírez",
      edad: 45,
      email: "jose.ramirez@email.com",
      lugarTrabajo: "Constructora del Pacífico",
      ocupacion: "Ingeniero civil",
      salarioMensual: 8000,
    },
  
    {
      id: 4,
      nombre: "María Fernández",
      edad: 33,
      email: "maria.fernandez@email.com",
      lugarTrabajo: "Supermercados La Economía",
      ocupacion: "Administrativa",
      salarioMensual: 1200,
    },
  ];

exports.clientes = clientes;

exports.obtenerCliente = (req, res) => {
    return res.json(clientes)
};

exports.obtenerClientePorID = (req, res) => {
    const id = parseInt(req.params.id);
    const cliente = clientes.find(c => c.id === id);
    
    if (!cliente) {
        return res.status(404).json({ message: 'Cliente no encontrado' });
    }

    res.json(cliente);
};

exports.crearCliente = (req, res) => {
    const {nombre, edad, email, lugarTrabajo, ocupacion, salarioMensual} = req.body;

    if (!nombre || !edad || !email || !lugarTrabajo || !ocupacion || !salarioMensual) {
        return res.status(400).json({
            message: 'Faltan campos obligatorios'
        });
    }

    // Validar email duplicado
    const existe = clientes.find(c => c.email === email);

    if (existe) {
        return res.status(409).json({
            message: 'El email ya está registrado'
        });
    }

    const newCliente = {id: Date.now(), nombre, edad, email, lugarTrabajo, ocupacion, salarioMensual};

    clientes.push(newCliente);

    res.status(201).json({cliente: newCliente});
};

exports.actualizarCliente = (req, res) => {
    const id = Number(req.params.id);
    const data = req.body;

    const index = clientes.findIndex(c => c.id === id);

    if (index === -1) {
        return res.status(404).json({
            message: 'Cliente no encontrado'
        });
    }

    // Validación de email duplicado
    if (data.email) {
        const emailExiste = clientes.find(
            c => c.email === data.email && c.id !== id
        );

        if (emailExiste) {
            return res.status(409).json({
                message: 'El email ya está en uso'
            });
        }
    }

    clientes[index] = {...clientes[index], ...data};

    res.json({cliente: clientes[index]});
};

exports.eliminarCliente = (req, res) => {
    const id = Number(req.params.id);

    const index = clientes.findIndex(c => c.id === id);

    if (index === -1) {
        return res.status(404).json({message: 'Cliente no encontrado'});
    }

    const eliminado = clientes.splice(index, 1);

    res.json({message: 'Cliente eliminado correctamente', cliente: eliminado[0]
    });
};
