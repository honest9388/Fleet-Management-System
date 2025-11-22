'use strict';

const express = require('express');
const Joi = require('joi');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { Op } = require('sequelize');
const { Cost, Vehicle } = require('../models');
const { authRequired } = require('../middleware/auth');

const router = express.Router();

// Configure multer for receipt uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '..', '..', 'uploads', 'costs');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, `cost-${uniqueSuffix}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
});

// Get all costs with filters
router.get('/', authRequired, async (req, res) => {
  try {
    const {
      vehicleId,
      category,
      projectCode,
      costCenter,
      startDate,
      endDate,
      limit = 50,
      offset = 0,
    } = req.query;

    const where = {};
    if (vehicleId) where.vehicleId = vehicleId;
    if (category) where.category = category;
    if (projectCode) where.projectCode = projectCode;
    if (costCenter) where.costCenter = costCenter;

    if (startDate || endDate) {
      where.date = {};
      if (startDate) where.date[Op.gte] = startDate;
      if (endDate) where.date[Op.lte] = endDate;
    }

    const costs = await Cost.findAndCountAll({
      where,
      include: [
        { model: Vehicle, attributes: ['id', 'plateNumber', 'make', 'model'] },
      ],
      order: [['date', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset),
    });

    res.json({
      data: costs.rows,
      total: costs.count,
      limit: parseInt(limit),
      offset: parseInt(offset),
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get single cost
router.get('/:id', authRequired, async (req, res) => {
  try {
    const cost = await Cost.findByPk(req.params.id, {
      include: [
        { model: Vehicle, attributes: ['id', 'plateNumber', 'make', 'model'] },
      ],
    });
    if (!cost) return res.status(404).json({ error: 'Cost not found' });
    res.json(cost);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create cost
router.post('/', authRequired, upload.single('receipt'), async (req, res) => {
  const schema = Joi.object({
    vehicleId: Joi.number().required(),
    date: Joi.string().required(),
    category: Joi.string().valid('fuel', 'maintenance', 'toll', 'parking', 'other').required(),
    amountZmw: Joi.number().required(),
    notes: Joi.string().allow('', null).optional(),
    projectCode: Joi.string().allow('', null).optional(),
    costCenter: Joi.string().allow('', null).optional(),
    department: Joi.string().allow('', null).optional(),
  });
  const { value, error } = schema.validate(req.body);
  if (error) return res.status(400).json({ error: error.message });

  try {
    const receiptUrl = req.file ? `/uploads/costs/${req.file.filename}` : null;
    const cost = await Cost.create({
      ...value,
      receiptUrl,
    });

    const created = await Cost.findByPk(cost.id, {
      include: [
        { model: Vehicle, attributes: ['id', 'plateNumber', 'make', 'model'] },
      ],
    });

    res.status(201).json(created);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update cost
router.patch('/:id', authRequired, upload.single('receipt'), async (req, res) => {
  const schema = Joi.object({
    date: Joi.string().optional(),
    category: Joi.string().valid('fuel', 'maintenance', 'toll', 'parking', 'other').optional(),
    amountZmw: Joi.number().optional(),
    notes: Joi.string().allow('', null).optional(),
    projectCode: Joi.string().allow('', null).optional(),
    costCenter: Joi.string().allow('', null).optional(),
    department: Joi.string().allow('', null).optional(),
  });
  const { value, error } = schema.validate(req.body);
  if (error) return res.status(400).json({ error: error.message });

  try {
    const cost = await Cost.findByPk(req.params.id);
    if (!cost) return res.status(404).json({ error: 'Cost not found' });

    if (req.file) {
      value.receiptUrl = `/uploads/costs/${req.file.filename}`;
    }

    await cost.update(value);
    const updated = await Cost.findByPk(cost.id, {
      include: [
        { model: Vehicle, attributes: ['id', 'plateNumber', 'make', 'model'] },
      ],
    });

    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete cost
router.delete('/:id', authRequired, async (req, res) => {
  try {
    const cost = await Cost.findByPk(req.params.id);
    if (!cost) return res.status(404).json({ error: 'Cost not found' });
    await cost.destroy();
    res.json({ message: 'Cost deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;


