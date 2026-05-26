require('dotenv').config();

const express = require('express');
const app = express();
const clienteRoutes = require('./src/routes/clientesRoutes');
const creditosRoutes = require('./src/routes/creditoRoutes');
const documentosRoutes = require('./src/routes/documentosRoutes')
const reanalisisRoutes = require('./src/routes/reanalisisRoutes');
const auditoriaRoutes = require('./src/routes/auditoriaRoutes');
const reporteRoutes = require('./src/routes/reporteRoutes');
const creditoActivoRoutes = require('./src/routes/creditoActivoRoutes');

app.use(express.json());
app.use('/clientes', clienteRoutes);
app.use('/cliente', documentosRoutes); 
app.use('/solicitudes-credito', creditosRoutes);
app.use('/solicitudes-credito', reanalisisRoutes);
app.use('/solicitudes-credito', auditoriaRoutes);
app.use('/reportes', reporteRoutes);
app.use('/creditos-activos', creditoActivoRoutes);

// Versionado futuro sugerido:
// app.use('/api/v1/clientes', clienteRoutes);
// app.use('/api/v1/cliente', documentosRoutes);
// app.use('/api/v1/solicitudes-credito', creditosRoutes);
// app.use('/api/v1/solicitudes-credito', reanalisisRoutes);
// app.use('/api/v1/solicitudes-credito', auditoriaRoutes);
// app.use('/api/v1/reportes', reporteRoutes);
// app.use('/api/v1/creditos-activos', creditoActivoRoutes);

const PORT = 3000;

app.listen(PORT, () => {
    console.log(`Servidor corriendo en puerto ${PORT}`);
});
