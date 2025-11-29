'use strict';

const express = require('express');
const { Op } = require('sequelize');
const { Vehicle, Compliance, Maintenance, User, Reminder } = require('../models');
const { authRequired } = require('../middleware/auth');

const router = express.Router();

// Get license expiry reminders
router.get('/license-expiry', authRequired, async (req, res) => {
  try {
    const { days = 30 } = req.query;
    const daysAhead = parseInt(days);
    const today = new Date();
    const futureDate = new Date();
    futureDate.setDate(today.getDate() + daysAhead);

    const vehicles = await Vehicle.findAll({
      where: {
        licenseExpiry: {
          [Op.between]: [today, futureDate],
        },
        isActive: true,
      },
      order: [['licenseExpiry', 'ASC']],
    });

    const reminders = vehicles.map(v => {
      const daysUntilExpiry = Math.ceil((new Date(v.licenseExpiry) - today) / (1000 * 60 * 60 * 24));
      return {
        vehicleId: v.id,
        plateNumber: v.plateNumber,
        make: v.make,
        model: v.model,
        expiryDate: v.licenseExpiry,
        daysUntilExpiry,
        status: daysUntilExpiry <= 7 ? 'critical' : daysUntilExpiry <= 14 ? 'warning' : 'upcoming',
      };
    });

    res.json({
      period: `${daysAhead} days`,
      count: reminders.length,
      reminders,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get persisted reminders (from DB)
router.get('/', authRequired, async (req, res) => {
  try {
    const reminders = await Reminder.findAll({
      include: [{ model: Vehicle, attributes: ['id', 'plateNumber', 'make', 'model'], required: false }],
      order: [['dueDate', 'ASC'], ['createdAt', 'DESC']],
    });
    res.json({ count: reminders.length, reminders });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get insurance expiry reminders
router.get('/insurance-expiry', authRequired, async (req, res) => {
  try {
    const { days = 30 } = req.query;
    const daysAhead = parseInt(days);
    const today = new Date();
    const futureDate = new Date();
    futureDate.setDate(today.getDate() + daysAhead);

    const vehicles = await Vehicle.findAll({
      where: {
        insuranceExpiry: {
          [Op.between]: [today, futureDate],
        },
        isActive: true,
      },
      order: [['insuranceExpiry', 'ASC']],
    });

    const reminders = vehicles.map(v => {
      const daysUntilExpiry = Math.ceil((new Date(v.insuranceExpiry) - today) / (1000 * 60 * 60 * 24));
      return {
        vehicleId: v.id,
        plateNumber: v.plateNumber,
        make: v.make,
        model: v.model,
        expiryDate: v.insuranceExpiry,
        daysUntilExpiry,
        status: daysUntilExpiry <= 7 ? 'critical' : daysUntilExpiry <= 14 ? 'warning' : 'upcoming',
      };
    });

    res.json({
      period: `${daysAhead} days`,
      count: reminders.length,
      reminders,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get maintenance reminders
router.get('/maintenance', authRequired, async (req, res) => {
  try {
    const { days = 30, type } = req.query;
    const daysAhead = parseInt(days);
    const today = new Date();
    const futureDate = new Date();
    futureDate.setDate(today.getDate() + daysAhead);

    const where = {
      date: {
        [Op.between]: [today, futureDate],
      },
    };

    if (type) where.type = type;

    const maintenance = await Maintenance.findAll({
      where,
      include: [
        {
          model: Vehicle,
          attributes: ['id', 'plateNumber', 'make', 'model'],
        },
      ],
      order: [['date', 'ASC']],
    });

    const reminders = maintenance.map(m => {
      const daysUntil = Math.ceil((new Date(m.date) - today) / (1000 * 60 * 60 * 24));
      return {
        maintenanceId: m.id,
        vehicleId: m.vehicleId,
        vehicle: m.Vehicle,
        type: m.type,
        scheduledDate: m.date,
        daysUntil,
        status: daysUntil <= 7 ? 'critical' : daysUntil <= 14 ? 'warning' : 'upcoming',
        notes: m.notes,
        costZmw: m.costZmw,
      };
    });

    res.json({
      period: `${daysAhead} days`,
      count: reminders.length,
      reminders,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get all reminders (combined)
router.get('/all', authRequired, async (req, res) => {
  try {
    const { days = 30 } = req.query;
    const daysAhead = parseInt(days);
    const today = new Date();
    const futureDate = new Date();
    futureDate.setDate(today.getDate() + daysAhead);

    // License expiry
    const licenseVehicles = await Vehicle.findAll({
      where: {
        licenseExpiry: {
          [Op.between]: [today, futureDate],
        },
        isActive: true,
      },
      order: [['licenseExpiry', 'ASC']],
    });

    // Insurance expiry
    const insuranceVehicles = await Vehicle.findAll({
      where: {
        insuranceExpiry: {
          [Op.between]: [today, futureDate],
        },
        isActive: true,
      },
      order: [['insuranceExpiry', 'ASC']],
    });

    // Maintenance
    const maintenance = await Maintenance.findAll({
      where: {
        date: {
          [Op.between]: [today, futureDate],
        },
      },
      include: [
        {
          model: Vehicle,
          attributes: ['id', 'plateNumber', 'make', 'model'],
        },
      ],
      order: [['date', 'ASC']],
    });

    // Active compliance issues
    const compliance = await Compliance.findAll({
      where: {
        status: 'active',
        severity: {
          [Op.in]: ['high', 'critical'],
        },
      },
      include: [
        {
          model: Vehicle,
          attributes: ['id', 'plateNumber', 'make', 'model'],
          required: false,
        },
        {
          model: User,
          as: 'Driver',
          attributes: ['id', 'name', 'email'],
          required: false,
        },
      ],
      order: [['severity', 'DESC'], ['date', 'DESC']],
    });

    const licenseReminders = licenseVehicles.map(v => {
      const daysUntilExpiry = Math.ceil((new Date(v.licenseExpiry) - today) / (1000 * 60 * 60 * 24));
      return {
        type: 'license_expiry',
        vehicleId: v.id,
        plateNumber: v.plateNumber,
        make: v.make,
        model: v.model,
        expiryDate: v.licenseExpiry,
        daysUntilExpiry,
        status: daysUntilExpiry <= 7 ? 'critical' : daysUntilExpiry <= 14 ? 'warning' : 'upcoming',
      };
    });

    const insuranceReminders = insuranceVehicles.map(v => {
      const daysUntilExpiry = Math.ceil((new Date(v.insuranceExpiry) - today) / (1000 * 60 * 60 * 24));
      return {
        type: 'insurance_expiry',
        vehicleId: v.id,
        plateNumber: v.plateNumber,
        make: v.make,
        model: v.model,
        expiryDate: v.insuranceExpiry,
        daysUntilExpiry,
        status: daysUntilExpiry <= 7 ? 'critical' : daysUntilExpiry <= 14 ? 'warning' : 'upcoming',
      };
    });

    const maintenanceReminders = maintenance.map(m => {
      const daysUntil = Math.ceil((new Date(m.date) - today) / (1000 * 60 * 60 * 24));
      return {
        type: 'maintenance',
        maintenanceId: m.id,
        vehicleId: m.vehicleId,
        vehicle: m.Vehicle,
        scheduledDate: m.date,
        maintenanceType: m.type,
        daysUntil,
        status: daysUntil <= 7 ? 'critical' : daysUntil <= 14 ? 'warning' : 'upcoming',
      };
    });

    const complianceReminders = compliance.map(c => ({
      type: 'compliance',
      complianceId: c.id,
      vehicleId: c.vehicleId,
      vehicle: c.Vehicle,
      driver: c.Driver,
      complianceType: c.type,
      severity: c.severity,
      description: c.description,
      date: c.date,
    }));

    // Combine and sort by priority
    const allReminders = [
      ...licenseReminders,
      ...insuranceReminders,
      ...maintenanceReminders,
      ...complianceReminders,
    ].sort((a, b) => {
      const priority = { critical: 0, warning: 1, high: 2, medium: 3, low: 4, upcoming: 5 };
      const aPriority = priority[a.status] || priority[a.severity] || 99;
      const bPriority = priority[b.status] || priority[b.severity] || 99;
      return aPriority - bPriority;
    });

    res.json({
      period: `${daysAhead} days`,
      summary: {
        license: licenseReminders.length,
        insurance: insuranceReminders.length,
        maintenance: maintenanceReminders.length,
        compliance: complianceReminders.length,
        total: allReminders.length,
      },
      reminders: allReminders,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;

