'use strict';

const express = require('express');
const Joi = require('joi');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { Compliance, Vehicle, User } = require('../models');
const { authRequired, requireRole } = require('../middleware/auth');

const router = express.Router();

// Configure multer for document uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '..', '..', 'uploads', 'compliance');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, `comp-${uniqueSuffix}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
});

// Get all compliance records
router.get('/', authRequired, async (req, res) => {
  try {
    const { vehicleId, driverId, type, status, severity, limit = 50, offset = 0 } = req.query;
    const where = {};
    if (vehicleId) where.vehicleId = vehicleId;
    if (driverId) where.driverId = driverId;
    if (type) where.type = type;
    if (status) where.status = status;
    if (severity) where.severity = severity;

    const compliance = await Compliance.findAndCountAll({
      where,
      include: [
        { model: Vehicle, attributes: ['id', 'plateNumber', 'make', 'model'], required: false },
        { model: User, as: 'Driver', attributes: ['id', 'name', 'email'], required: false },
        { model: User, as: 'Resolver', attributes: ['id', 'name', 'email'], required: false },
      ],
      order: [['date', 'DESC'], ['createdAt', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset),
    });

    res.json({
      data: compliance.rows,
      total: compliance.count,
      limit: parseInt(limit),
      offset: parseInt(offset),
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get single compliance record
router.get('/:id', authRequired, async (req, res) => {
  try {
    const compliance = await Compliance.findByPk(req.params.id, {
      include: [
        { model: Vehicle, attributes: ['id', 'plateNumber', 'make', 'model'], required: false },
        { model: User, as: 'Driver', attributes: ['id', 'name', 'email'], required: false },
        { model: User, as: 'Resolver', attributes: ['id', 'name', 'email'], required: false },
      ],
    });
    if (!compliance) return res.status(404).json({ error: 'Compliance record not found' });
    res.json(compliance);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create compliance record
router.post('/', authRequired, upload.array('documents', 10), async (req, res) => {
  const schema = Joi.object({
    vehicleId: Joi.number().allow(null).optional(),
    driverId: Joi.number().allow(null).optional(),
    type: Joi.string().valid('license_expiry', 'insurance_expiry', 'violation', 'accident', 'license_suspension').required(),
    date: Joi.string().required(),
    expiryDate: Joi.string().allow(null).optional(),
    description: Joi.string().allow('', null).optional(),
    severity: Joi.string().valid('low', 'medium', 'high', 'critical').default('medium'),
    status: Joi.string().valid('active', 'resolved', 'warning').default('active'),
  });

  const { value, error } = schema.validate(req.body);
  if (error) return res.status(400).json({ error: error.message });

  try {
    // Validate driverId if provided
    if (value.driverId) {
      const driver = await User.findByPk(value.driverId);
      if (!driver) {
        return res.status(400).json({ error: 'Driver not found for provided driverId' });
      }
    }

    const documents = req.files ? req.files.map(file => `/uploads/compliance/${file.filename}`) : [];

    const compliance = await Compliance.create({
      ...value,
      documents: documents.length > 0 ? documents : null,
    });

    const created = await Compliance.findByPk(compliance.id, {
      include: [
        { model: Vehicle, attributes: ['id', 'plateNumber', 'make', 'model'], required: false },
        { model: User, as: 'Driver', attributes: ['id', 'name', 'email'], required: false },
        { model: User, as: 'Resolver', attributes: ['id', 'name', 'email'], required: false },
      ],
    });

    res.status(201).json(created);
  } catch (error) {
    // Friendly handling for FK constraint errors
    if (error.name === 'SequelizeForeignKeyConstraintError' || /foreign key constraint/i.test(error.message || '')) {
      return res.status(400).json({ error: 'Invalid reference: related record not found' });
    }
    res.status(500).json({ error: error.message });
  }
});

// Update compliance record
router.patch('/:id', authRequired, upload.array('documents', 10), async (req, res) => {
  const schema = Joi.object({
    type: Joi.string().valid('license_expiry', 'insurance_expiry', 'violation', 'accident', 'license_suspension').optional(),
    date: Joi.string().optional(),
    expiryDate: Joi.string().allow(null).optional(),
    description: Joi.string().allow('', null).optional(),
    severity: Joi.string().valid('low', 'medium', 'high', 'critical').optional(),
    status: Joi.string().valid('active', 'resolved', 'warning').optional(),
  });

  const { value, error } = schema.validate(req.body);
  if (error) return res.status(400).json({ error: error.message });

  try {
    const compliance = await Compliance.findByPk(req.params.id);
    if (!compliance) return res.status(404).json({ error: 'Compliance record not found' });

    // Handle status change to resolved
    if (value.status === 'resolved' && compliance.status !== 'resolved') {
      value.resolvedAt = new Date();
      value.resolvedBy = req.user.id;
    }

    // Add new documents to existing ones
    if (req.files && req.files.length > 0) {
      const newDocuments = req.files.map(file => `/uploads/compliance/${file.filename}`);
      const existingDocuments = compliance.documents || [];
      value.documents = [...existingDocuments, ...newDocuments];
    }

    await compliance.update(value);
    const updated = await Compliance.findByPk(compliance.id, {
      include: [
        { model: Vehicle, attributes: ['id', 'plateNumber', 'make', 'model'], required: false },
        { model: User, as: 'Driver', attributes: ['id', 'name', 'email'], required: false },
        { model: User, as: 'Resolver', attributes: ['id', 'name', 'email'], required: false },
      ],
    });

    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete compliance record
router.delete('/:id', authRequired, requireRole('admin'), async (req, res) => {
  try {
    const compliance = await Compliance.findByPk(req.params.id);
    if (!compliance) return res.status(404).json({ error: 'Compliance record not found' });
    await compliance.destroy();
    res.json({ message: 'Compliance record deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;