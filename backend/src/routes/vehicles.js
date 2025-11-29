'use strict';

const express = require('express');
const Joi = require('joi');
const { Vehicle, Trip, Booking, Maintenance, Cost } = require('../models');
const { authRequired, requireRole } = require('../middleware/auth');

const router = express.Router();

// Get all vehicles with filters
router.get('/', authRequired, async (req, res) => {
  try {
    const { isActive, fuelType, limit = 100, offset = 0 } = req.query;
    const where = {};
    if (isActive !== undefined) where.isActive = isActive === 'true';
    if (fuelType) where.fuelType = fuelType;

    const vehicles = await Vehicle.findAndCountAll({
      where,
      order: [['plateNumber', 'ASC']],
      limit: parseInt(limit),
      offset: parseInt(offset),
    });

    res.json({
      data: vehicles.rows,
      total: vehicles.count,
      limit: parseInt(limit),
      offset: parseInt(offset),
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get single vehicle with details
router.get('/:id', authRequired, async (req, res) => {
  try {
    const vehicle = await Vehicle.findByPk(req.params.id, {
      include: [
        {
          model: Trip,
          attributes: ['id', 'date', 'distanceKm', 'fuelLiters'],
          limit: 10,
          order: [['date', 'DESC']],
          required: false,
        },
        {
          model: Booking,
          attributes: ['id', 'startDate', 'endDate', 'status'],
          limit: 10,
          order: [['startDate', 'DESC']],
          required: false,
        },
        {
          model: Maintenance,
          attributes: ['id', 'date', 'type', 'costZmw'],
          limit: 10,
          order: [['date', 'DESC']],
          required: false,
        },
      ],
    });
    if (!vehicle) return res.status(404).json({ error: 'Vehicle not found' });
    res.json(vehicle);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create vehicle
router.post('/', authRequired, requireRole('admin'), async (req, res) => {
  const schema = Joi.object({
    plateNumber: Joi.string().required(),
    make: Joi.string().required(),
    model: Joi.string().required(),
    year: Joi.number().integer().optional(),
    fuelType: Joi.string().valid('petrol', 'diesel', 'hybrid', 'electric').optional(),
    odometerKm: Joi.number().integer().min(0).optional(),
    licenseExpiry: Joi.date().optional(),
    insuranceExpiry: Joi.date().optional(),
    isActive: Joi.boolean().optional(),
  });
  const { value, error } = schema.validate(req.body);
  if (error) return res.status(400).json({ error: error.message });
  try {
    const vehicle = await Vehicle.create(value);
    res.status(201).json(vehicle);
  } catch (e) {
    // Provide more detailed validation messages for Sequelize errors
    if (e.name === 'SequelizeUniqueConstraintError') {
      // Prefer a friendlier message when unique constraint fails (e.g., plateNumber)
      const fields = e.fields || {};
      const keys = Object.keys(fields);
      if (keys.length) {
        const messages = keys.map(k => {
          if (k === 'plateNumber' || k.toLowerCase().includes('plate')) return 'A vehicle with that plate number already exists';
          return `${k} must be unique`;
        });
        return res.status(409).json({ error: messages.join('; ') });
      }
      // Fallback to aggregated error messages if available
      const detailsFallback = (e.errors || []).map(err => err.message).join('; ');
      return res.status(409).json({ error: detailsFallback || e.message });
    }
    if (e.name === 'SequelizeValidationError') {
      const details = (e.errors || []).map(err => err.message).join('; ');
      return res.status(400).json({ error: details || e.message });
    }
    res.status(400).json({ error: e.message });
  }
});

// Update vehicle
router.patch('/:id', authRequired, requireRole('admin'), async (req, res) => {
  const schema = Joi.object({
    plateNumber: Joi.string().optional(),
    make: Joi.string().optional(),
    model: Joi.string().optional(),
    year: Joi.number().integer().optional(),
    fuelType: Joi.string().valid('petrol', 'diesel', 'hybrid', 'electric').optional(),
    odometerKm: Joi.number().integer().min(0).optional(),
    licenseExpiry: Joi.date().optional(),
    insuranceExpiry: Joi.date().optional(),
    isActive: Joi.boolean().optional(),
  });
  const { value, error } = schema.validate(req.body);
  if (error) return res.status(400).json({ error: error.message });
  try {
    const vehicle = await Vehicle.findByPk(req.params.id);
    if (!vehicle) return res.status(404).json({ error: 'Vehicle not found' });
    await vehicle.update(value);
    res.json(vehicle);
  } catch (e) {
    if (e.name === 'SequelizeUniqueConstraintError') {
      const fields = e.fields || {};
      const keys = Object.keys(fields);
      if (keys.length) {
        const messages = keys.map(k => {
          if (k === 'plateNumber' || k.toLowerCase().includes('plate')) return 'A vehicle with that plate number already exists';
          return `${k} must be unique`;
        });
        return res.status(409).json({ error: messages.join('; ') });
      }
      const detailsFallback = (e.errors || []).map(err => err.message).join('; ');
      return res.status(409).json({ error: detailsFallback || e.message });
    }
    if (e.name === 'SequelizeValidationError') {
      const details = (e.errors || []).map(err => err.message).join('; ');
      return res.status(400).json({ error: details || e.message });
    }
    res.status(400).json({ error: e.message });
  }
});

// Delete vehicle
router.delete('/:id', authRequired, requireRole('admin'), async (req, res) => {
  try {
    const vehicle = await Vehicle.findByPk(req.params.id);
    if (!vehicle) return res.status(404).json({ error: 'Vehicle not found' });
    await vehicle.destroy();
    res.json({ message: 'Vehicle deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;


