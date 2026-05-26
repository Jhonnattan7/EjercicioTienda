const express = require('express');
const app = express();
const PORT = process.env.PORT || 3000;

const medicosRoutes = require('./routes/medicos.routes');
const expedientesRoutes = require('./routes/expedientes.routes');

// Middleware para parsear JSON
app.use(express.json());
app.use('/medicos', medicosRoutes);
app.use('/pacientes/:idPaciente/expediente', expedientesRoutes);

// Ruta base
app.get('/', (req, res) => {
    res.send('API Hospital San Rafael - Módulo Médico activo');
});

// Levantar el servidor
app.listen(PORT, () => {
    console.log(`Servidor de Hospital San Rafael corriendo en http://localhost:${PORT}`);
});
