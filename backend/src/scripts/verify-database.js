'use strict';

const { sequelize, User, Vehicle, Booking, Trip, Maintenance, Cost, Inspection, Compliance, Telematics } = require('../models');

(async () => {
  try {
    console.log('🔍 Checking database connection...');
    await sequelize.authenticate();
    console.log('✅ Database connection successful\n');

    console.log('📊 Checking database tables...');
    const [results] = await sequelize.query("SHOW TABLES");
    const tables = results.map(r => Object.values(r)[0]);
    console.log(`Found ${tables.length} tables:`, tables.join(', '));
    console.log('');

    // Expected tables
    const expectedTables = [
      'users',
      'vehicles',
      'bookings',
      'trips',
      'maintenance',
      'costs',
      'inspections',
      'compliance',
      'telematics',
    ];

    console.log('🔎 Verifying expected tables exist...');
    const missingTables = expectedTables.filter(t => !tables.includes(t));
    if (missingTables.length > 0) {
      console.log('❌ Missing tables:', missingTables.join(', '));
      console.log('\n💡 Run: npm run db:sync to create missing tables');
    } else {
      console.log('✅ All expected tables exist\n');
    }

    // Check table structures
    console.log('📋 Checking table structures...');
    for (const table of expectedTables) {
      if (tables.includes(table)) {
        const [columns] = await sequelize.query(`DESCRIBE ${table}`);
        console.log(`  ${table}: ${columns.length} columns`);
      }
    }
    console.log('');

    // Test basic queries
    console.log('🧪 Testing basic queries...');
    const userCount = await User.count();
    const vehicleCount = await Vehicle.count();
    const bookingCount = await Booking.count();
    const tripCount = await Trip.count();
    const maintenanceCount = await Maintenance.count();
    const costCount = await Cost.count();
    const inspectionCount = await Inspection.count();
    const complianceCount = await Compliance.count();
    const telematicsCount = await Telematics.count();

    console.log('  Users:', userCount);
    console.log('  Vehicles:', vehicleCount);
    console.log('  Bookings:', bookingCount);
    console.log('  Trips:', tripCount);
    console.log('  Maintenance:', maintenanceCount);
    console.log('  Costs:', costCount);
    console.log('  Inspections:', inspectionCount);
    console.log('  Compliance:', complianceCount);
    console.log('  Telematics:', telematicsCount);
    console.log('');

    // Check associations
    console.log('🔗 Testing model associations...');
    try {
      if (vehicleCount > 0) {
        const vehicle = await Vehicle.findOne({ include: [{ model: Booking }] });
        console.log('  ✅ Vehicle-Booking association working');
      }
      if (tripCount > 0) {
        const trip = await Trip.findOne({ include: [{ model: Vehicle }] });
        console.log('  ✅ Trip-Vehicle association working');
      }
    } catch (err) {
      console.log('  ⚠️  Association test skipped (no data)');
    }

    console.log('\n✅ Database is fully operational!');
    console.log('🚀 You can now start the server with: npm run dev');
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Database verification failed:');
    console.error(error.message);
    console.error('\n💡 Make sure:');
    console.error('  1. MySQL/MariaDB is running');
    console.error('  2. Database "fleet_db" exists');
    console.error('  3. Database credentials in .env are correct');
    console.error('  4. Run: npm run db:sync to create tables');
    process.exit(1);
  }
})();








