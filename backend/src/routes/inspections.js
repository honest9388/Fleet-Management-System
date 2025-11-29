'use strict';

const express = require('express');
const Joi = require('joi');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { Inspection, Vehicle, Trip, User } = require('../models');
const { authRequired } = require('../middleware/auth');

const router = express.Router();

// Configure multer for multiple files
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '..', '..', 'uploads', 'inspections');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, `insp-${uniqueSuffix}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|mp4|mov|avi/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (mimetype && extname) {
      return cb(null, true);
    }
    cb(new Error('Only image and video files are allowed'));
  },
});

// Get all inspections
router.get('/', authRequired, async (req, res) => {
  try {
    const { vehicleId, tripId, type, status, limit = 50, offset = 0 } = req.query;
    const where = {};
    if (vehicleId) where.vehicleId = vehicleId;
    if (tripId) where.tripId = tripId;
    if (type) where.type = type;
    if (status) where.status = status;

    const inspections = await Inspection.findAndCountAll({
      where,
      include: [
        { model: Vehicle, attributes: ['id', 'plateNumber', 'make', 'model'] },
        { model: Trip, attributes: ['id', 'date', 'route'], required: false },
        { model: User, as: 'Inspector', attributes: ['id', 'name', 'email'], required: false },
      ],
      order: [['date', 'DESC'], ['createdAt', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset),
    });

    res.json({
      data: inspections.rows,
      total: inspections.count,
      limit: parseInt(limit),
      offset: parseInt(offset),
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get single inspection
router.get('/:id', authRequired, async (req, res) => {
  try {
    const inspection = await Inspection.findByPk(req.params.id, {
      include: [
        { model: Vehicle, attributes: ['id', 'plateNumber', 'make', 'model'] },
        { model: Trip, attributes: ['id', 'date', 'route'], required: false },
        { model: User, as: 'Inspector', attributes: ['id', 'name', 'email'], required: false },
      ],
    });
    if (!inspection) return res.status(404).json({ error: 'Inspection not found' });
    res.json(inspection);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create inspection
router.post('/', authRequired, upload.fields([
  { name: 'photos', maxCount: 10 },
  { name: 'videos', maxCount: 5 },
]), async (req, res) => {
  const schema = Joi.object({
    vehicleId: Joi.number().required(),
    tripId: Joi.number().optional(),
    date: Joi.string().required(),
    type: Joi.string().valid('pre-trip', 'post-trip', 'periodic', 'incident').required(),
    inspectorId: Joi.number().optional(),
    odometerKm: Joi.number().optional(),
    status: Joi.string().valid('passed', 'failed', 'conditional').default('passed'),
    notes: Joi.string().allow('', null).optional(),
    issues: Joi.array().items(Joi.string()).optional(),
  });

  const { value, error } = schema.validate(req.body);
  if (error) return res.status(400).json({ error: error.message });

  try {
    // Process uploaded files
    const photos = req.files?.photos ? req.files.photos.map(file => `/uploads/inspections/${file.filename}`) : [];
    const videos = req.files?.videos ? req.files.videos.map(file => `/uploads/inspections/${file.filename}`) : [];

    const inspection = await Inspection.create({
      ...value,
      inspectorId: value.inspectorId || req.user.id,
      photos: photos.length > 0 ? photos : null,
      videos: videos.length > 0 ? videos : null,
      issues: value.issues || null,
    });

    const created = await Inspection.findByPk(inspection.id, {
      include: [
        { model: Vehicle, attributes: ['id', 'plateNumber', 'make', 'model'] },
        { model: Trip, attributes: ['id', 'date', 'route'], required: false },
        { model: User, as: 'Inspector', attributes: ['id', 'name', 'email'], required: false },
      ],
    });

    res.status(201).json(created);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update inspection
router.patch('/:id', authRequired, upload.fields([
  { name: 'photos', maxCount: 10 },
  { name: 'videos', maxCount: 5 },
]), async (req, res) => {
  const schema = Joi.object({
    date: Joi.string().optional(),
    type: Joi.string().valid('pre-trip', 'post-trip', 'periodic', 'incident').optional(),
    odometerKm: Joi.number().optional(),
    status: Joi.string().valid('passed', 'failed', 'conditional').optional(),
    notes: Joi.string().allow('', null).optional(),
    issues: Joi.array().items(Joi.string()).optional(),
  });

  const { value, error } = schema.validate(req.body);
  if (error) return res.status(400).json({ error: error.message });

  try {
    const inspection = await Inspection.findByPk(req.params.id);
    if (!inspection) return res.status(404).json({ error: 'Inspection not found' });

    // Process uploaded files
    if (req.files?.photos) {
      const photos = req.files.photos.map(file => `/uploads/inspections/${file.filename}`);
      const existingPhotos = inspection.photos || [];
      value.photos = [...existingPhotos, ...photos];
    }

    if (req.files?.videos) {
      const videos = req.files.videos.map(file => `/uploads/inspections/${file.filename}`);
      const existingVideos = inspection.videos || [];
      value.videos = [...existingVideos, ...videos];
    }

    await inspection.update(value);
    const updated = await Inspection.findByPk(inspection.id, {
      include: [
        { model: Vehicle, attributes: ['id', 'plateNumber', 'make', 'model'] },
        { model: Trip, attributes: ['id', 'date', 'route'], required: false },
        { model: User, as: 'Inspector', attributes: ['id', 'name', 'email'], required: false },
      ],
    });

    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete inspection
router.delete('/:id', authRequired, async (req, res) => {
  try {
    const inspection = await Inspection.findByPk(req.params.id);
    if (!inspection) return res.status(404).json({ error: 'Inspection not found' });
    await inspection.destroy();
    res.json({ message: 'Inspection deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;









