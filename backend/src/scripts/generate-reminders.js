'use strict';

const { sequelize, Vehicle, Maintenance, Reminder } = require('../models');

(async () => {
  try {
    await sequelize.authenticate();
    console.log('🔌 Connected. Generating reminders...');

    const daysAhead = Number(process.env.REMINDER_DAYS || 30);
    const today = new Date();
    const futureDate = new Date();
    futureDate.setDate(today.getDate() + daysAhead);

    // License expiries
    const licenseVehicles = await Vehicle.findAll({
      where: {
        licenseExpiry: {
          [require('sequelize').Op.between]: [today, futureDate],
        },
        isActive: true,
      },
    });

    for (const v of licenseVehicles) {
      const dueDate = v.licenseExpiry ? new Date(v.licenseExpiry) : null;
      const daysUntilExpiry = dueDate ? Math.ceil((dueDate - today) / (1000 * 60 * 60 * 24)) : null;
      const status = daysUntilExpiry <= 7 ? 'critical' : daysUntilExpiry <= 14 ? 'warning' : 'upcoming';
      // Upsert-like behavior: don't duplicate exact vehicle/type/dueDate
      const exists = await Reminder.findOne({ where: { vehicleId: v.id, type: 'license_expiry', dueDate } });
      if (!exists) {
        await Reminder.create({ vehicleId: v.id, type: 'license_expiry', message: `License expiry for ${v.plateNumber}`, dueDate, status });
        console.log(`Created license reminder for ${v.plateNumber} due ${dueDate}`);
      }
    }

    // Insurance expiries
    const insuranceVehicles = await Vehicle.findAll({
      where: {
        insuranceExpiry: {
          [require('sequelize').Op.between]: [today, futureDate],
        },
        isActive: true,
      },
    });

    for (const v of insuranceVehicles) {
      const dueDate = v.insuranceExpiry ? new Date(v.insuranceExpiry) : null;
      const daysUntilExpiry = dueDate ? Math.ceil((dueDate - today) / (1000 * 60 * 60 * 24)) : null;
      const status = daysUntilExpiry <= 7 ? 'critical' : daysUntilExpiry <= 14 ? 'warning' : 'upcoming';
      const exists = await Reminder.findOne({ where: { vehicleId: v.id, type: 'insurance_expiry', dueDate } });
      if (!exists) {
        await Reminder.create({ vehicleId: v.id, type: 'insurance_expiry', message: `Insurance expiry for ${v.plateNumber}`, dueDate, status });
        console.log(`Created insurance reminder for ${v.plateNumber} due ${dueDate}`);
      }
    }

    // Maintenance scheduled in next period
    const maintenance = await Maintenance.findAll({ where: { date: { [require('sequelize').Op.between]: [today, futureDate] } } });
    for (const m of maintenance) {
      const dueDate = m.date ? new Date(m.date) : null;
      const daysUntil = dueDate ? Math.ceil((dueDate - today) / (1000 * 60 * 60 * 24)) : null;
      const status = daysUntil <= 7 ? 'critical' : daysUntil <= 14 ? 'warning' : 'upcoming';
      const exists = await Reminder.findOne({ where: { vehicleId: m.vehicleId, type: 'maintenance', dueDate, message: m.type } });
      if (!exists) {
        await Reminder.create({ vehicleId: m.vehicleId, type: 'maintenance', message: `Maintenance (${m.type})`, dueDate, status });
        console.log(`Created maintenance reminder for vehicle ${m.vehicleId} on ${dueDate}`);
      }
    }

    console.log('✅ Reminders generation complete');
    process.exit(0);
  } catch (e) {
    console.error('❌ Reminders generation failed');
    console.error(e.message);
    process.exit(1);
  }
})();
