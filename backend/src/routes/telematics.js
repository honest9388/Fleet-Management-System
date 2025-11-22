'use strict';

const express = require('express');
const Joi = require('joi');
const { Op } = require('sequelize');
const { Telematics, Vehicle, Trip } = require('../models');
const { authRequired, requireRole } = require('../middleware/auth');

const router = express.Router();

// Get telematics data
router.get('/', authRequired, async (req, res) => {
  try {
    const {
      vehicleId,
      tripId,
      eventType,
      startDate,
      endDate,
      limit = 100,
      offset = 0,
    } = req.query;

    const where = {};
    if (vehicleId) where.vehicleId = vehicleId;
    if (tripId) where.tripId = tripId;
    if (eventType) where.eventType = eventType;

    if (startDate || endDate) {
      where.timestamp = {};
      if (startDate) where.timestamp[Op.gte] = new Date(startDate);
      if (endDate) where.timestamp[Op.lte] = new Date(endDate);
    }

    const telematics = await Telematics.findAndCountAll({
      where,
      include: [
        { model: Vehicle, attributes: ['id', 'plateNumber', 'make', 'model'] },
        { model: Trip, attributes: ['id', 'date', 'route'], required: false },
      ],
      order: [['timestamp', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset),
    });

    res.json({
      data: telematics.rows,
      total: telematics.count,
      limit: parseInt(limit),
      offset: parseInt(offset),
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get current location of vehicles
router.get('/current-locations', authRequired, async (req, res) => {
  try {
    const { vehicleId } = req.query;
    const where = {};
    if (vehicleId) where.vehicleId = vehicleId;

    // Get latest location for each vehicle
    const { Vehicle, sequelize } = require('../models');
    const vehicles = await Vehicle.findAll({
      where: vehicleId ? { id: vehicleId } : {},
      attributes: ['id', 'plateNumber', 'make', 'model'],
      include: [{
        model: Telematics,
        as: 'Telematics',
        attributes: [
          'latitude',
          'longitude',
          'speed',
          'heading',
          'timestamp',
          'fuelLevel',
          'odometerKm',
        ],
        order: [['timestamp', 'DESC']],
        limit: 1,
        required: false,
      }],
    });

    const locations = vehicles.map(v => ({
      vehicleId: v.id,
      plateNumber: v.plateNumber,
      make: v.make,
      model: v.model,
      location: v.Telematics && v.Telematics.length > 0 ? {
        latitude: v.Telematics[0].latitude,
        longitude: v.Telematics[0].longitude,
        speed: v.Telematics[0].speed,
        heading: v.Telematics[0].heading,
        timestamp: v.Telematics[0].timestamp,
        fuelLevel: v.Telematics[0].fuelLevel,
        odometerKm: v.Telematics[0].odometerKm,
      } : null,
    }));

    res.json(locations);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create telematics data point
router.post('/', authRequired, async (req, res) => {
  const schema = Joi.object({
    vehicleId: Joi.number().required(),
    tripId: Joi.number().allow(null).optional(),
    timestamp: Joi.date().optional(),
    latitude: Joi.number().required(),
    longitude: Joi.number().required(),
    speed: Joi.number().allow(null).optional(),
    heading: Joi.number().allow(null).optional(),
    altitude: Joi.number().allow(null).optional(),
    fuelLevel: Joi.number().min(0).max(100).allow(null).optional(),
    engineRpm: Joi.number().allow(null).optional(),
    engineTemp: Joi.number().allow(null).optional(),
    batteryVoltage: Joi.number().allow(null).optional(),
    odometerKm: Joi.number().allow(null).optional(),
    eventType: Joi.string().valid('location', 'ignition_on', 'ignition_off', 'speed_alert', 'geofence', 'maintenance_reminder').allow(null).optional(),
    metadata: Joi.object().allow(null).optional(),
  });

  const { value, error } = schema.validate(req.body);
  if (error) return res.status(400).json({ error: error.message });

  try {
    const telematics = await Telematics.create({
      ...value,
      timestamp: value.timestamp || new Date(),
    });

    const created = await Telematics.findByPk(telematics.id, {
      include: [
        { model: Vehicle, attributes: ['id', 'plateNumber', 'make', 'model'] },
        { model: Trip, attributes: ['id', 'date', 'route'], required: false },
      ],
    });

    res.status(201).json(created);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get route for a trip
router.get('/trip/:tripId/route', authRequired, async (req, res) => {
  try {
    const telematics = await Telematics.findAll({
      where: { tripId: req.params.tripId },
      attributes: ['latitude', 'longitude', 'timestamp', 'speed', 'heading'],
      order: [['timestamp', 'ASC']],
    });

    res.json({
      tripId: req.params.tripId,
      points: telematics,
      count: telematics.length,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get fuel efficiency data
router.get('/fuel-efficiency', authRequired, requireRole('admin', 'finance'), async (req, res) => {
  try {
    const { vehicleId, startDate, endDate } = req.query;
    const { Trip, sequelize } = require('../models');
    const { Op } = require('sequelize');

    const where = {};
    if (vehicleId) where.vehicleId = vehicleId;
    if (startDate || endDate) {
      where.date = {};
      if (startDate) where.date[Op.gte] = startDate;
      if (endDate) where.date[Op.lte] = endDate;
    }

    const trips = await Trip.findAll({
      where,
      attributes: [
        'vehicleId',
        [sequelize.fn('SUM', sequelize.col('distanceKm')), 'totalDistance'],
        [sequelize.fn('SUM', sequelize.col('fuelLiters')), 'totalFuel'],
        [sequelize.fn('AVG', sequelize.col('fuelLiters')), 'avgFuel'],
      ],
      group: ['vehicleId'],
      include: [
        { model: Vehicle, attributes: ['id', 'plateNumber', 'make', 'model'] },
      ],
    });

    const efficiency = trips.map(trip => ({
      vehicleId: trip.vehicleId,
      vehicle: trip.Vehicle,
      totalDistance: parseFloat(trip.dataValues.totalDistance || 0),
      totalFuel: parseFloat(trip.dataValues.totalFuel || 0),
      avgFuel: parseFloat(trip.dataValues.avgFuel || 0),
      efficiency: trip.dataValues.totalFuel > 0
        ? (parseFloat(trip.dataValues.totalDistance) / parseFloat(trip.dataValues.totalFuel)).toFixed(2)
        : 0,
    }));

    res.json(efficiency);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;









