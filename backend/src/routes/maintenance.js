'use strict';

const express = require('express');
const Joi = require('joi');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { Op } = require('sequelize');
const { Maintenance, Vehicle } = require('../models');
const { authRequired } = require('../middleware/auth');

const router = express.Router();

// Configure multer for receipt and attachments uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '..', '..', 'uploads', 'maintenance');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, `maint-${uniqueSuffix}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 }, // 20MB per file limit (allow videos)
  fileFilter: (req, file, cb) => {
    // Allow images, pdf and common video types
    if (file.mimetype.startsWith('image/') || file.mimetype === 'application/pdf' || file.mimetype.startsWith('video/')) {
      cb(null, true)
    } else {
      cb(new Error('Unsupported file type'), false)
    }
  }
});

// Get all maintenance records with filters
router.get('/', authRequired, async (req, res) => {
  try {
    const {
      vehicleId,
      type,
      startDate,
      endDate,
      limit = 50,
      offset = 0,
    } = req.query;

    const where = {};
    if (vehicleId) where.vehicleId = vehicleId;
    if (type) where.type = type;

    if (startDate || endDate) {
      where.date = {};
      if (startDate) where.date[Op.gte] = startDate;
      if (endDate) where.date[Op.lte] = endDate;
    }

    // allow filtering by status and project/cost center
    if (req.query.status) where.status = req.query.status
    if (req.query.projectCode) where.projectCode = req.query.projectCode
    if (req.query.costCenter) where.costCenter = req.query.costCenter

    const maintenance = await Maintenance.findAndCountAll({
      where,
      include: [
        { model: Vehicle, attributes: ['id', 'plateNumber', 'make', 'model'] },
      ],
      order: [['date', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset),
    });

    res.json({
      data: maintenance.rows,
      total: maintenance.count,
      limit: parseInt(limit),
      offset: parseInt(offset),
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get single maintenance record
router.get('/:id', authRequired, async (req, res) => {
  try {
    const maintenance = await Maintenance.findByPk(req.params.id, {
      include: [
        { model: Vehicle, attributes: ['id', 'plateNumber', 'make', 'model'] },
      ],
    });
    if (!maintenance) return res.status(404).json({ error: 'Maintenance record not found' });
    res.json(maintenance);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create maintenance record (supports receipt + multiple attachments)
router.post('/', authRequired, upload.fields([{ name: 'receipt', maxCount: 1 }, { name: 'attachments', maxCount: 6 }]), async (req, res) => {
  const schema = Joi.object({
    vehicleId: Joi.number().required(),
    date: Joi.string().required(),
    type: Joi.string().valid('service', 'repair', 'inspection', 'license', 'insurance').required(),
    notes: Joi.string().allow('', null).optional(),
    costZmw: Joi.number().optional(),
    status: Joi.string().valid('scheduled', 'completed', 'cancelled').optional(),
    scheduledFor: Joi.string().optional().allow(null),
    projectCode: Joi.string().optional().allow(null, ''),
    costCenter: Joi.string().optional().allow(null, ''),
  });
  const { value, error } = schema.validate(req.body);
  if (error) return res.status(400).json({ error: error.message });

  try {
    const receiptFile = req.files && req.files.receipt && req.files.receipt[0]
    const receiptUrl = receiptFile ? `/uploads/maintenance/${receiptFile.filename}` : null;

    const attachmentsFiles = req.files && req.files.attachments ? req.files.attachments : []
    const attachments = attachmentsFiles.map((f) => `/uploads/maintenance/${f.filename}`)

    const maintenance = await Maintenance.create({
      ...value,
      receiptUrl,
      attachments: attachments.length ? attachments : null,
    });

    const created = await Maintenance.findByPk(maintenance.id, {
      include: [
        { model: Vehicle, attributes: ['id', 'plateNumber', 'make', 'model'] },
      ],
    });

    res.status(201).json(created);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update maintenance record
router.patch('/:id', authRequired, upload.fields([{ name: 'receipt', maxCount: 1 }, { name: 'attachments', maxCount: 6 }]), async (req, res) => {
  const schema = Joi.object({
    date: Joi.string().optional(),
    type: Joi.string().valid('service', 'repair', 'inspection', 'license', 'insurance').optional(),
    notes: Joi.string().allow('', null).optional(),
    costZmw: Joi.number().optional(),
    status: Joi.string().valid('scheduled', 'completed', 'cancelled').optional(),
    scheduledFor: Joi.string().optional().allow(null),
    projectCode: Joi.string().optional().allow(null, ''),
    costCenter: Joi.string().optional().allow(null, ''),
  });
  const { value, error } = schema.validate(req.body);
  if (error) return res.status(400).json({ error: error.message });

  try {
    const maintenance = await Maintenance.findByPk(req.params.id);
    if (!maintenance) return res.status(404).json({ error: 'Maintenance record not found' });

    // receipt
    const receiptFile = req.files && req.files.receipt && req.files.receipt[0]
    if (receiptFile) {
      value.receiptUrl = `/uploads/maintenance/${receiptFile.filename}`;
    }

    // attachments
    const attachmentsFiles = req.files && req.files.attachments ? req.files.attachments : []
    if (attachmentsFiles.length) {
      value.attachments = attachmentsFiles.map((f) => `/uploads/maintenance/${f.filename}`)
    }

    await maintenance.update(value);
    const updated = await Maintenance.findByPk(maintenance.id, {
      include: [
        { model: Vehicle, attributes: ['id', 'plateNumber', 'make', 'model'] },
      ],
    });

    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete maintenance record
router.delete('/:id', authRequired, async (req, res) => {
  try {
    const maintenance = await Maintenance.findByPk(req.params.id);
    if (!maintenance) return res.status(404).json({ error: 'Maintenance record not found' });
    await maintenance.destroy();
    res.json({ message: 'Maintenance record deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;


