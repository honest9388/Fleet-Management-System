'use strict';

const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

// Load env
dotenv.config();

const { sequelize } = require('./models');
const authRoutes = require('./routes/auth');
const vehicleRoutes = require('./routes/vehicles');
const bookingRoutes = require('./routes/bookings');
const tripRoutes = require('./routes/trips');
const maintenanceRoutes = require('./routes/maintenance');
const costRoutes = require('./routes/costs');
const inspectionRoutes = require('./routes/inspections');
const complianceRoutes = require('./routes/compliance');
const telematicsRoutes = require('./routes/telematics');
const dashboardRoutes = require('./routes/dashboard');
const reportsRoutes = require('./routes/reports');
const remindersRoutes = require('./routes/reminders');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Root
app.get('/', (_req, res) => {
  res.type('text/plain').send('WVZ Fleet API is running. See /api/health');
});

// Static uploads
const uploadDir = process.env.UPLOAD_DIR || path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}
app.use('/uploads', express.static(uploadDir));

// Health
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'fleet-api', timestamp: new Date().toISOString() });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/vehicles', vehicleRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/trips', tripRoutes);
app.use('/api/maintenance', maintenanceRoutes);
app.use('/api/costs', costRoutes);
app.use('/api/inspections', inspectionRoutes);
app.use('/api/compliance', complianceRoutes);
app.use('/api/telematics', telematicsRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/reminders', remindersRoutes);

// Error handler
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || 'Server error' });
});

const PORT = process.env.PORT || 4000;

async function start() {
  try {
    await sequelize.authenticate();
    // In development or when explicitly forced, apply schema alterations so new columns (e.g. department)
    // are added automatically. In production this should be managed via migrations.
    const forceAlter = process.env.FORCE_DB_SYNC === 'true' || process.env.NODE_ENV !== 'production';
    if (forceAlter) {
      console.log('Running schema sync with alter=true (development mode)');
      await sequelize.sync({ alter: true });
    } else {
      await sequelize.sync();
    }
    // Bind to all interfaces so devices on the same LAN can reach the API
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`API running on http://0.0.0.0:${PORT} (bound to all interfaces)`);
    });
  } catch (e) {
    console.error('Failed to start server:', e);
    process.exit(1);
  }
}

start();


