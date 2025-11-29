'use strict';

const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config();

const { sequelize } = require('./models');

// Import routes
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

// CORS (allow your frontend origin)
app.use(cors({
  origin: "http://localhost:5173", // Change if your frontend runs elsewhere
  credentials: true,
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Root endpoint
app.get('/', (_req, res) => {
  res.type('text/plain').send('WVZ Fleet API is running. See /api/health');
});

// Static uploads
const uploadDir = process.env.UPLOAD_DIR || path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}
app.use('/uploads', express.static(uploadDir));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'fleet-api',
    timestamp: new Date().toISOString()
  });
});

// API routes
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
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || 'Server error' });
});

const PORT = process.env.PORT || 4000;

async function start() {
  try {
    console.log('Connecting to the database...');
    await sequelize.authenticate();
    console.log('Database connection successful!');

    // Only sync schema if in development or forced
    const forceAlter = process.env.FORCE_DB_SYNC === 'true' || process.env.NODE_ENV !== 'production';
    if (forceAlter) {
      console.log('Running schema sync with alter=true (development mode)');
      await sequelize.sync({ alter: true });
    } else {
      await sequelize.sync();
    }

    // Start server
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`API running on http://localhost:${PORT}`);
      console.log('Frontend can now access this API at http://localhost:4000');
    });

  } catch (err) {
    console.error('\n⚠️  Failed to start server. Database might not be ready.');
    console.error('Please make sure your database exists, credentials in .env are correct, and MySQL is running.');
    console.error('Error details:', err.message);
    process.exit(1);
  }
}

start();
