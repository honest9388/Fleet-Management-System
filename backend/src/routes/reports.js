'use strict';

const express = require('express');
const { Op } = require('sequelize');
const {
  Vehicle,
  Booking,
  Trip,
  Maintenance,
  Cost,
  Inspection,
  Compliance,
  User,
  sequelize,
} = require('../models');
const { authRequired, requireRole } = require('../middleware/auth');

const router = express.Router();

// Generate vehicle usage report
router.get('/vehicle-usage', authRequired, async (req, res) => {
  try {
    const { vehicleId, startDate, endDate } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({ error: 'startDate and endDate are required' });
    }

    const where = {
      date: {
        [Op.gte]: startDate,
        [Op.lte]: endDate,
      },
    };

    if (vehicleId) where.vehicleId = vehicleId;

    const trips = await Trip.findAll({
      where,
      include: [
        {
          model: Vehicle,
          attributes: ['id', 'plateNumber', 'make', 'model', 'fuelType'],
        },
        {
          model: User,
          as: 'Driver',
          attributes: ['id', 'name', 'email'],
          required: false,
        },
        {
          model: Booking,
          attributes: ['id', 'purpose', 'projectCode', 'costCenter'],
          required: false,
        },
      ],
      order: [['date', 'ASC']],
    });

    const summary = await Trip.findAll({
      where,
      attributes: [
        'vehicleId',
        [sequelize.fn('COUNT', sequelize.col('id')), 'tripCount'],
        [sequelize.fn('SUM', sequelize.col('distanceKm')), 'totalDistance'],
        [sequelize.fn('SUM', sequelize.col('fuelLiters')), 'totalFuel'],
        [sequelize.fn('SUM', sequelize.col('fuelCostZmw')), 'totalFuelCost'],
      ],
      group: ['vehicleId'],
      include: [
        {
          model: Vehicle,
          attributes: ['id', 'plateNumber', 'make', 'model'],
        },
      ],
    });

    res.json({
      period: { startDate, endDate },
      summary: summary.map(s => ({
        vehicleId: s.vehicleId,
        vehicle: s.Vehicle,
        tripCount: parseInt(s.dataValues.tripCount || 0),
        totalDistance: parseFloat(s.dataValues.totalDistance || 0),
        totalFuel: parseFloat(s.dataValues.totalFuel || 0),
        totalFuelCost: parseFloat(s.dataValues.totalFuelCost || 0),
        efficiency: s.dataValues.totalFuel > 0
          ? (parseFloat(s.dataValues.totalDistance) / parseFloat(s.dataValues.totalFuel)).toFixed(2)
          : 0,
      })),
      trips: trips,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Generate cost report
router.get('/costs', authRequired, requireRole('admin', 'finance'), async (req, res) => {
  try {
    const { startDate, endDate, vehicleId, projectCode, costCenter, category } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({ error: 'startDate and endDate are required' });
    }

    const where = {
      date: {
        [Op.gte]: startDate,
        [Op.lte]: endDate,
      },
    };

    if (vehicleId) where.vehicleId = vehicleId;
    if (projectCode) where.projectCode = projectCode;
    if (costCenter) where.costCenter = costCenter;
    if (category) where.category = category;

    const costs = await Cost.findAll({
      where,
      include: [
        {
          model: Vehicle,
          attributes: ['id', 'plateNumber', 'make', 'model'],
        },
      ],
      order: [['date', 'ASC']],
    });

    const summary = await Cost.findAll({
      where,
      attributes: [
        'category',
        'projectCode',
        'costCenter',
        [sequelize.fn('SUM', sequelize.col('amountZmw')), 'totalAmount'],
        [sequelize.fn('COUNT', sequelize.col('id')), 'count'],
      ],
      group: ['category', 'projectCode', 'costCenter'],
      order: [[sequelize.fn('SUM', sequelize.col('amountZmw')), 'DESC']],
    });

    const total = await Cost.sum('amountZmw', where) || 0;

    res.json({
      period: { startDate, endDate },
      total: parseFloat(total),
      summary: summary.map(s => ({
        category: s.category,
        projectCode: s.projectCode,
        costCenter: s.costCenter,
        totalAmount: parseFloat(s.dataValues.totalAmount || 0),
        count: parseInt(s.dataValues.count || 0),
      })),
      costs: costs,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Generate maintenance report
router.get('/maintenance', authRequired, async (req, res) => {
  try {
    const { startDate, endDate, vehicleId, type } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({ error: 'startDate and endDate are required' });
    }

    const where = {
      date: {
        [Op.gte]: startDate,
        [Op.lte]: endDate,
      },
    };

    if (vehicleId) where.vehicleId = vehicleId;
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

    const summary = await Maintenance.findAll({
      where,
      attributes: [
        'type',
        [sequelize.fn('SUM', sequelize.col('costZmw')), 'totalCost'],
        [sequelize.fn('COUNT', sequelize.col('id')), 'count'],
      ],
      group: ['type'],
      order: [[sequelize.fn('SUM', sequelize.col('costZmw')), 'DESC']],
    });

    const total = await Maintenance.sum('costZmw', where) || 0;

    res.json({
      period: { startDate, endDate },
      total: parseFloat(total),
      summary: summary.map(s => ({
        type: s.type,
        totalCost: parseFloat(s.dataValues.totalCost || 0),
        count: parseInt(s.dataValues.count || 0),
      })),
      maintenance: maintenance,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Generate compliance report
router.get('/compliance', authRequired, requireRole('admin'), async (req, res) => {
  try {
    const { startDate, endDate, status, severity, type } = req.query;

    const where = {};
    if (startDate || endDate) {
      where.date = {};
      if (startDate) where.date[Op.gte] = startDate;
      if (endDate) where.date[Op.lte] = endDate;
    }
    if (status) where.status = status;
    if (severity) where.severity = severity;
    if (type) where.type = type;

    const compliance = await Compliance.findAll({
      where,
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
        {
          model: User,
          as: 'Resolver',
          attributes: ['id', 'name', 'email'],
          required: false,
        },
      ],
      order: [['date', 'DESC']],
    });

    const summary = await Compliance.findAll({
      where,
      attributes: [
        'type',
        'status',
        'severity',
        [sequelize.fn('COUNT', sequelize.col('id')), 'count'],
      ],
      group: ['type', 'status', 'severity'],
    });

    res.json({
      period: { startDate, endDate },
      summary: summary.map(s => ({
        type: s.type,
        status: s.status,
        severity: s.severity,
        count: parseInt(s.dataValues.count || 0),
      })),
      compliance: compliance,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Generate inspection report
router.get('/inspections', authRequired, async (req, res) => {
  try {
    const { startDate, endDate, vehicleId, type, status } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({ error: 'startDate and endDate are required' });
    }

    const where = {
      date: {
        [Op.gte]: startDate,
        [Op.lte]: endDate,
      },
    };

    if (vehicleId) where.vehicleId = vehicleId;
    if (type) where.type = type;
    if (status) where.status = status;

    const inspections = await Inspection.findAll({
      where,
      include: [
        {
          model: Vehicle,
          attributes: ['id', 'plateNumber', 'make', 'model'],
        },
        {
          model: User,
          as: 'Inspector',
          attributes: ['id', 'name', 'email'],
          required: false,
        },
      ],
      order: [['date', 'ASC']],
    });

    const summary = await Inspection.findAll({
      where,
      attributes: [
        'status',
        'type',
        [sequelize.fn('COUNT', sequelize.col('id')), 'count'],
      ],
      group: ['status', 'type'],
    });

    res.json({
      period: { startDate, endDate },
      summary: summary.map(s => ({
        status: s.status,
        type: s.type,
        count: parseInt(s.dataValues.count || 0),
      })),
      inspections: inspections,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Generate booking report
router.get('/bookings', authRequired, async (req, res) => {
  try {
    const { startDate, endDate, vehicleId, status, projectCode } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({ error: 'startDate and endDate are required' });
    }

    const where = {
      startDate: {
        [Op.gte]: startDate,
        [Op.lte]: endDate,
      },
    };

    if (vehicleId) where.vehicleId = vehicleId;
    if (status) where.status = status;
    if (projectCode) where.projectCode = projectCode;

    const bookings = await Booking.findAll({
      where,
      include: [
        {
          model: Vehicle,
          attributes: ['id', 'plateNumber', 'make', 'model'],
        },
        {
          model: User,
          attributes: ['id', 'name', 'email'],
        },
        {
          model: User,
          as: 'Approver',
          attributes: ['id', 'name', 'email'],
          required: false,
        },
      ],
      order: [['startDate', 'ASC']],
    });

    const summary = await Booking.findAll({
      where,
      attributes: [
        'status',
        'projectCode',
        [sequelize.fn('COUNT', sequelize.col('id')), 'count'],
      ],
      group: ['status', 'projectCode'],
    });

    res.json({
      period: { startDate, endDate },
      summary: summary.map(s => ({
        status: s.status,
        projectCode: s.projectCode,
        count: parseInt(s.dataValues.count || 0),
      })),
      bookings: bookings,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;

