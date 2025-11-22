'use strict';

const express = require('express');
const Joi = require('joi');
const { Op } = require('sequelize');
const { Booking, Vehicle, User, Trip } = require('../models');
const { authRequired, requireRole } = require('../middleware/auth');

const router = express.Router();

// Get all bookings with filters
router.get('/', authRequired, async (req, res) => {
  try {
    const {
      vehicleId,
      userId,
      status,
      startDate,
      endDate,
      projectCode,
      limit = 50,
      offset = 0,
    } = req.query;

    const where = {};
    if (vehicleId) where.vehicleId = vehicleId;
    if (userId) where.userId = userId;
    if (status) where.status = status;
    if (projectCode) where.projectCode = projectCode;

    if (startDate || endDate) {
      where.startDate = {};
      if (startDate) where.startDate[Op.gte] = new Date(startDate);
      if (endDate) where.startDate[Op.lte] = new Date(endDate);
    }

    const bookings = await Booking.findAndCountAll({
      where,
      include: [
        { model: Vehicle, attributes: ['id', 'plateNumber', 'make', 'model', 'isActive'] },
        { model: User, attributes: ['id', 'name', 'email'] },
        { model: User, as: 'Approver', attributes: ['id', 'name', 'email'], required: false },
      ],
      order: [['startDate', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset),
    });

    res.json({
      data: bookings.rows,
      total: bookings.count,
      limit: parseInt(limit),
      offset: parseInt(offset),
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Check vehicle availability
// NOTE: placed before the '/:id' route so the static path isn't shadowed by the param route
router.get('/availability/:vehicleId', authRequired, async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    if (!startDate || !endDate) {
      return res.status(400).json({ error: 'startDate and endDate are required' });
    }

    const vehicle = await Vehicle.findByPk(req.params.vehicleId);
    if (!vehicle) return res.status(404).json({ error: 'Vehicle not found' });
    if (!vehicle.isActive) {
      return res.json({ available: false, reason: 'Vehicle is inactive' });
    }

    // Check for overlapping bookings
    const conflictingBookings = await Booking.findAll({
      where: {
        vehicleId: req.params.vehicleId,
        status: {
          [Op.in]: ['pending', 'approved'],
        },
        [Op.or]: [
          {
            startDate: {
              [Op.between]: [new Date(startDate), new Date(endDate)],
            },
          },
          {
            endDate: {
              [Op.between]: [new Date(startDate), new Date(endDate)],
            },
          },
          {
            [Op.and]: [
              { startDate: { [Op.lte]: new Date(startDate) } },
              { endDate: { [Op.gte]: new Date(endDate) } },
            ],
          },
        ],
      },
    });

    const available = conflictingBookings.length === 0;
    res.json({
      available,
      vehicle: {
        id: vehicle.id,
        plateNumber: vehicle.plateNumber,
        make: vehicle.make,
        model: vehicle.model,
      },
      conflictingBookings: available ? [] : conflictingBookings.map(b => ({
        id: b.id,
        startDate: b.startDate,
        endDate: b.endDate,
        status: b.status,
      })),
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get single booking
router.get('/:id', authRequired, async (req, res) => {
  try {
    const booking = await Booking.findByPk(req.params.id, {
      include: [
        { model: Vehicle, attributes: ['id', 'plateNumber', 'make', 'model', 'isActive'] },
        { model: User, attributes: ['id', 'name', 'email'] },
        { model: User, as: 'Approver', attributes: ['id', 'name', 'email'], required: false },
        { model: Trip, attributes: ['id', 'date', 'distanceKm', 'status'], required: false },
      ],
    });
    if (!booking) return res.status(404).json({ error: 'Booking not found' });
    res.json(booking);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create booking
router.post('/', authRequired, async (req, res) => {
  const schema = Joi.object({
    vehicleId: Joi.number().required(),
    userId: Joi.number().optional(),
    startDate: Joi.date().required(),
    endDate: Joi.date().required(),
    purpose: Joi.string().allow('', null).optional(),
    projectCode: Joi.string().allow('', null).optional(),
    costCenter: Joi.string().allow('', null).optional(),
    department: Joi.string().allow('', null).optional(),
  });
  const { value, error } = schema.validate(req.body);
  if (error) return res.status(400).json({ error: error.message });

  try {
    // Validate date ordering
    const sd = new Date(value.startDate);
    const ed = new Date(value.endDate);
    if (isNaN(sd.getTime()) || isNaN(ed.getTime())) {
      return res.status(400).json({ error: 'Invalid startDate or endDate' });
    }
    if (sd > ed) {
      return res.status(400).json({ error: 'startDate must be before or equal to endDate' });
    }
    // Check vehicle availability
    const vehicle = await Vehicle.findByPk(value.vehicleId);
    if (!vehicle) return res.status(404).json({ error: 'Vehicle not found' });
    if (!vehicle.isActive) return res.status(400).json({ error: 'Vehicle is inactive' });

    // Check for conflicting bookings
    const conflictingBookings = await Booking.findAll({
      where: {
        vehicleId: value.vehicleId,
        status: {
          [Op.in]: ['pending', 'approved'],
        },
        [Op.or]: [
          {
            startDate: {
              [Op.between]: [new Date(value.startDate), new Date(value.endDate)],
            },
          },
          {
            endDate: {
              [Op.between]: [new Date(value.startDate), new Date(value.endDate)],
            },
          },
          {
            [Op.and]: [
              { startDate: { [Op.lte]: new Date(value.startDate) } },
              { endDate: { [Op.gte]: new Date(value.endDate) } },
            ],
          },
        ],
      },
    });

    if (conflictingBookings.length > 0) {
      return res.status(409).json({
        error: 'Vehicle is not available for the selected dates',
        conflictingBookings: conflictingBookings.map(b => ({
          id: b.id,
          startDate: b.startDate,
          endDate: b.endDate,
        })),
      });
    }

    const booking = await Booking.create({
      ...value,
      userId: value.userId || req.user?.id,
    });

    const created = await Booking.findByPk(booking.id, {
      include: [
        { model: Vehicle, attributes: ['id', 'plateNumber', 'make', 'model'] },
        { model: User, attributes: ['id', 'name', 'email'] },
      ],
    });

    res.status(201).json(created);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Change status (admin only for approval/rejection)
router.patch('/:id/status', authRequired, requireRole('admin'), async (req, res) => {
  const schema = Joi.object({
    status: Joi.string().valid('pending', 'approved', 'rejected', 'completed').required(),
    note: Joi.string().allow('', null).optional(),
  });
  const { value, error } = schema.validate(req.body);
  if (error) return res.status(400).json({ error: error.message });
  const booking = await Booking.findByPk(req.params.id);
  if (!booking) return res.status(404).json({ error: 'Not found' });

  booking.status = value.status;
  // If admin approves or rejects via this endpoint, record approver info
  if (['approved', 'rejected'].includes(value.status)) {
    booking.approverId = req.user.id;
    booking.approvedAt = new Date();
    if (value.note) booking.approvalNote = value.note;
  }

  await booking.save();
  res.json(booking);
});

// Approve or reject with note (admin only)
router.post('/:id/approve', authRequired, requireRole('admin'), async (req, res) => {
  const schema = Joi.object({
    approve: Joi.boolean().required(),
    note: Joi.string().allow('', null).optional(),
  });
  const { value, error } = schema.validate(req.body);
  if (error) return res.status(400).json({ error: error.message });
  const booking = await Booking.findByPk(req.params.id);
  if (!booking) return res.status(404).json({ error: 'Not found' });
  booking.status = value.approve ? 'approved' : 'rejected';
  booking.approverId = req.user.id;
  booking.approvalNote = value.note || null;
  booking.approvedAt = new Date();
  await booking.save();
  res.json(booking);
});

module.exports = router;


