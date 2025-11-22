'use strict';

const express = require('express');
const Joi = require('joi');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { Op } = require('sequelize');
const { Trip, Vehicle, User, Booking, sequelize } = require('../models');
const { authRequired } = require('../middleware/auth');

const router = express.Router();

// Configure multer for multiple files
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '..', '..', 'uploads', 'trips');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, `trip-${uniqueSuffix}${ext}`);
  },
});

// File filter: photos -> images only; receipts -> images or pdf
const fileFilter = (req, file, cb) => {
  const field = file.fieldname;
  const mime = file.mimetype;
  const imageMimes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  const receiptMimes = [...imageMimes, 'application/pdf'];
  if (field === 'photos') {
    return imageMimes.includes(mime) ? cb(null, true) : cb(new Error('Invalid photo file type'));
  }
  if (field === 'receipts') {
    return receiptMimes.includes(mime) ? cb(null, true) : cb(new Error('Invalid receipt file type'));
  }
  // default reject
  cb(new Error('Invalid file field'));
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
});

// Get all trips with filters
router.get('/', authRequired, async (req, res) => {
  try {
    const {
      vehicleId,
      driverId,
      bookingId,
      status,
      startDate,
      endDate,
      projectCode,
      limit = 50,
      offset = 0,
    } = req.query;

    const where = {};
    if (vehicleId) where.vehicleId = vehicleId;
    if (driverId) where.driverId = driverId;
    if (bookingId) where.bookingId = bookingId;
    if (status) where.status = status;
    if (projectCode) where.projectCode = projectCode;

    if (startDate || endDate) {
      where.date = {};
      if (startDate) where.date[Op.gte] = startDate;
      if (endDate) where.date[Op.lte] = endDate;
    }

    const trips = await Trip.findAndCountAll({
      where,
      include: [
        { model: Vehicle, attributes: ['id', 'plateNumber', 'make', 'model'] },
        { model: User, as: 'Driver', attributes: ['id', 'name', 'email'], required: false },
        { model: Booking, attributes: ['id', 'purpose', 'projectCode'], required: false },
      ],
      order: [['date', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset),
    });

    res.json({
      data: trips.rows,
      total: trips.count,
      limit: parseInt(limit),
      offset: parseInt(offset),
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get single trip
router.get('/:id', authRequired, async (req, res) => {
  try {
    const trip = await Trip.findByPk(req.params.id, {
      include: [
        { model: Vehicle, attributes: ['id', 'plateNumber', 'make', 'model'] },
        { model: User, as: 'Driver', attributes: ['id', 'name', 'email'], required: false },
        { model: Booking, attributes: ['id', 'purpose', 'projectCode'], required: false },
      ],
    });
    if (!trip) return res.status(404).json({ error: 'Trip not found' });
    res.json(trip);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create trip
router.post('/', authRequired, upload.fields([
  { name: 'receipts', maxCount: 10 },
  { name: 'photos', maxCount: 20 },
]), async (req, res) => {
  const schema = Joi.object({
    vehicleId: Joi.number().required(),
    bookingId: Joi.number().allow(null).optional(),
    driverId: Joi.number().optional(),
    date: Joi.string().required(),
    startTime: Joi.date().optional(),
    endTime: Joi.date().optional(),
    startLocation: Joi.string().allow('', null).optional(),
    endLocation: Joi.string().allow('', null).optional(),
    startOdometerKm: Joi.number().required(),
    endOdometerKm: Joi.number().required(),
    route: Joi.string().allow('', null).optional(),
    purpose: Joi.string().allow('', null).optional(),
    projectCode: Joi.string().allow('', null).optional(),
    costCenter: Joi.string().allow('', null).optional(),
    department: Joi.string().allow('', null).optional(),
    fuelLiters: Joi.number().optional(),
    fuelCostZmw: Joi.number().optional(),
    status: Joi.string().valid('scheduled', 'in-progress', 'completed', 'cancelled').default('completed'),
    notes: Joi.string().allow('', null).optional(),
  });

  const { value, error } = schema.validate(req.body);
  if (error) return res.status(400).json({ error: error.message });

  try {
    // Business validations
    if (value.endOdometerKm < value.startOdometerKm) {
      return res.status(400).json({ error: 'endOdometerKm must be greater than or equal to startOdometerKm' });
    }

    // If linked to a booking, booking must be approved
    if (value.bookingId) {
      const booking = await Booking.findByPk(value.bookingId);
      if (!booking) return res.status(400).json({ error: 'Booking not found' });
      if (booking.status !== 'approved') return res.status(400).json({ error: 'Booking must be approved before creating a trip' });
    }

    // Use transaction to ensure trip creation and vehicle odometer update are atomic
    const t = await sequelize.transaction();
    try {
    // Process uploaded files
    const receipts = req.files?.receipts ? req.files.receipts.map(file => `/uploads/trips/${file.filename}`) : [];
    const photos = req.files?.photos ? req.files.photos.map(file => `/uploads/trips/${file.filename}`) : [];

    // Keep backward compatibility with old fuelReceiptUrl
    const fuelReceiptUrl = receipts.length > 0 ? receipts[0] : null;

    const trip = await Trip.create({
      ...value,
      driverId: value.driverId || req.user?.id,
      fuelReceiptUrl,
      receipts: receipts.length > 0 ? receipts : null,
      photos: photos.length > 0 ? photos : null,
    }, { transaction: t });

    // Update vehicle odometer if end odometer is higher
    if (value.endOdometerKm) {
      const vehicle = await Vehicle.findByPk(value.vehicleId, { transaction: t, lock: t.LOCK.UPDATE });
      if (vehicle && value.endOdometerKm > (vehicle.odometerKm || 0)) {
        await vehicle.update({ odometerKm: value.endOdometerKm }, { transaction: t });
      }
    }

    await t.commit();

    const created = await Trip.findByPk(trip.id, {
      include: [
        { model: Vehicle, attributes: ['id', 'plateNumber', 'make', 'model'] },
        { model: User, as: 'Driver', attributes: ['id', 'name', 'email'], required: false },
        { model: Booking, attributes: ['id', 'purpose', 'projectCode'], required: false },
      ],
    });

    res.status(201).json(created);
    } catch (err) {
      await t.rollback();
      throw err;
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update trip
router.patch('/:id', authRequired, upload.fields([
  { name: 'receipts', maxCount: 10 },
  { name: 'photos', maxCount: 20 },
]), async (req, res) => {
  const schema = Joi.object({
    date: Joi.string().optional(),
    startTime: Joi.date().optional(),
    endTime: Joi.date().optional(),
    startLocation: Joi.string().allow('', null).optional(),
    endLocation: Joi.string().allow('', null).optional(),
    startOdometerKm: Joi.number().optional(),
    endOdometerKm: Joi.number().optional(),
    route: Joi.string().allow('', null).optional(),
    purpose: Joi.string().allow('', null).optional(),
    projectCode: Joi.string().allow('', null).optional(),
    costCenter: Joi.string().allow('', null).optional(),
    department: Joi.string().allow('', null).optional(),
    fuelLiters: Joi.number().optional(),
    fuelCostZmw: Joi.number().optional(),
    status: Joi.string().valid('scheduled', 'in-progress', 'completed', 'cancelled').optional(),
    notes: Joi.string().allow('', null).optional(),
  });

  const { value, error } = schema.validate(req.body);
  if (error) return res.status(400).json({ error: error.message });

  try {
    const trip = await Trip.findByPk(req.params.id);
    if (!trip) return res.status(404).json({ error: 'Trip not found' });

    // If odometers are provided, validate
    const newStart = value.startOdometerKm !== undefined ? value.startOdometerKm : trip.startOdometerKm;
    const newEnd = value.endOdometerKm !== undefined ? value.endOdometerKm : trip.endOdometerKm;
    if (newEnd < newStart) return res.status(400).json({ error: 'endOdometerKm must be greater than or equal to startOdometerKm' });

    // Process uploaded files
    if (req.files?.receipts) {
      const newReceipts = req.files.receipts.map(file => `/uploads/trips/${file.filename}`);
      const existingReceipts = trip.receipts || [];
      value.receipts = [...existingReceipts, ...newReceipts];
      value.fuelReceiptUrl = value.receipts[0] || trip.fuelReceiptUrl;
    }

    if (req.files?.photos) {
      const newPhotos = req.files.photos.map(file => `/uploads/trips/${file.filename}`);
      const existingPhotos = trip.photos || [];
      value.photos = [...existingPhotos, ...newPhotos];
    }

    // Use transaction for update and vehicle odometer change
    const t = await sequelize.transaction();
    try {
      if (value.endOdometerKm) {
        const vehicle = await Vehicle.findByPk(trip.vehicleId, { transaction: t, lock: t.LOCK.UPDATE });
        if (vehicle && value.endOdometerKm > (vehicle.odometerKm || 0)) {
          await vehicle.update({ odometerKm: value.endOdometerKm }, { transaction: t });
        }
      }

      await trip.update(value, { transaction: t });
      await t.commit();
    } catch (err) {
      await t.rollback();
      throw err;
    }
    const updated = await Trip.findByPk(trip.id, {
      include: [
        { model: Vehicle, attributes: ['id', 'plateNumber', 'make', 'model'] },
        { model: User, as: 'Driver', attributes: ['id', 'name', 'email'], required: false },
        { model: Booking, attributes: ['id', 'purpose', 'projectCode'], required: false },
      ],
    });

    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete trip
router.delete('/:id', authRequired, async (req, res) => {
  try {
    const trip = await Trip.findByPk(req.params.id);
    if (!trip) return res.status(404).json({ error: 'Trip not found' });
    await trip.destroy();
    res.json({ message: 'Trip deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Start trip (set status to in-progress, set startTime/startOdometer)
router.post('/:id/start', authRequired, async (req, res) => {
  const { startOdometerKm, startTime } = req.body || {};
  const trip = await Trip.findByPk(req.params.id);
  if (!trip) return res.status(404).json({ error: 'Trip not found' });

  // if linked to booking, ensure booking approved
  if (trip.bookingId) {
    const booking = await Booking.findByPk(trip.bookingId);
    if (!booking) return res.status(400).json({ error: 'Linked booking not found' });
    if (booking.status !== 'approved') return res.status(400).json({ error: 'Booking must be approved before starting trip' });
  }

  if (trip.status === 'in-progress') return res.status(400).json({ error: 'Trip already in progress' });
  if (trip.status === 'completed') return res.status(400).json({ error: 'Trip already completed' });

  const t = await sequelize.transaction();
  try {
    const updates = { status: 'in-progress' };
    if (startTime) updates.startTime = startTime;
    if (startOdometerKm !== undefined) updates.startOdometerKm = startOdometerKm;

    await trip.update(updates, { transaction: t });

    // update vehicle odometer if provided
    if (startOdometerKm !== undefined) {
      const vehicle = await Vehicle.findByPk(trip.vehicleId, { transaction: t, lock: t.LOCK.UPDATE });
      if (vehicle && startOdometerKm > (vehicle.odometerKm || 0)) {
        await vehicle.update({ odometerKm: startOdometerKm }, { transaction: t });
      }
    }

    await t.commit();
    const updated = await Trip.findByPk(trip.id, {
      include: [
        { model: Vehicle, attributes: ['id', 'plateNumber', 'make', 'model'] },
        { model: User, as: 'Driver', attributes: ['id', 'name', 'email'], required: false },
      ],
    });
    res.json(updated);
  } catch (err) {
    await t.rollback();
    res.status(500).json({ error: err.message });
  }
});

// Finish trip (set status to completed, set endTime/endOdometer and compute distance)
router.post('/:id/finish', authRequired, async (req, res) => {
  const { endOdometerKm, endTime } = req.body || {};
  const trip = await Trip.findByPk(req.params.id);
  if (!trip) return res.status(404).json({ error: 'Trip not found' });

  if (trip.status === 'completed') return res.status(400).json({ error: 'Trip already completed' });

  // validate odometer
  const startOdo = trip.startOdometerKm || 0;
  if (endOdometerKm !== undefined && endOdometerKm < startOdo) return res.status(400).json({ error: 'endOdometerKm must be >= startOdometerKm' });

  const t = await sequelize.transaction();
  try {
    const updates = { status: 'completed' };
    if (endTime) updates.endTime = endTime;
    if (endOdometerKm !== undefined) updates.endOdometerKm = endOdometerKm;
    if (endOdometerKm !== undefined) updates.distanceKm = endOdometerKm - startOdo;

    await trip.update(updates, { transaction: t });

    // update vehicle odometer
    if (endOdometerKm !== undefined) {
      const vehicle = await Vehicle.findByPk(trip.vehicleId, { transaction: t, lock: t.LOCK.UPDATE });
      if (vehicle && endOdometerKm > (vehicle.odometerKm || 0)) {
        await vehicle.update({ odometerKm: endOdometerKm }, { transaction: t });
      }
    }

    await t.commit();
    const updated = await Trip.findByPk(trip.id, {
      include: [
        { model: Vehicle, attributes: ['id', 'plateNumber', 'make', 'model'] },
        { model: User, as: 'Driver', attributes: ['id', 'name', 'email'], required: false },
      ],
    });
    res.json(updated);
  } catch (err) {
    await t.rollback();
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;


