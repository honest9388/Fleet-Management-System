'use strict';

const express = require('express');
const jwt = require('jsonwebtoken');
const Joi = require('joi');
const { User } = require('../models');

const router = express.Router();

// Bootstrap endpoint to create first admin if none exists
router.post('/bootstrap-admin', async (req, res) => {
  const admin = await User.findOne({ where: { role: 'admin' } });
  if (admin) return res.status(400).json({ error: 'Admin already exists' });
  const { name = 'Admin', email = 'admin@wvz.org', password = 'admin123' } = req.body || {};
  const user = await User.createWithPassword({ name, email, password, role: 'admin' });
  res.json({ id: user.id, email: user.email });
});

router.post('/register', async (req, res) => {
  const schema = Joi.object({
    name: Joi.string().min(3).required(),
    email: Joi.string().email().required(),
    password: Joi.string().min(6).required(),
    role: Joi.string().valid('driver', 'admin', 'finance').default('driver'),
  });
  const { value, error } = schema.validate(req.body);
  if (error) return res.status(400).json({ error: error.message });
  try {
    const user = await User.createWithPassword(value);
    res.json({ id: user.id, email: user.email });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

router.post('/login', async (req, res) => {
  const schema = Joi.object({ email: Joi.string().email().required(), password: Joi.string().required() });
  const { value, error } = schema.validate(req.body);
  if (error) return res.status(400).json({ error: error.message });
  const user = await User.findOne({ where: { email: value.email } });
  if (!user || !user.verifyPassword(value.password)) return res.status(401).json({ error: 'Invalid credentials' });
  const token = jwt.sign({ id: user.id, role: user.role, name: user.name }, process.env.JWT_SECRET || 'dev', { expiresIn: '12h' });
  res.json({ token, user: { id: user.id, email: user.email, role: user.role, name: user.name } });
});

// Secure: allow an existing admin to create another admin/finance account by providing their own credentials
router.post('/create-admin-by-admin', async (req, res) => {
  const schema = Joi.object({
    creatorEmail: Joi.string().email().required(),
    creatorPassword: Joi.string().required(),
    name: Joi.string().min(3).required(),
    email: Joi.string().email().required(),
    password: Joi.string().min(6).required(),
    role: Joi.string().valid('admin', 'finance').required(),
  });
  const { value, error } = schema.validate(req.body);
  if (error) return res.status(400).json({ error: error.message });

  try {
    // authenticate creator
    const creator = await User.findOne({ where: { email: value.creatorEmail } });
    if (!creator || !creator.verifyPassword(value.creatorPassword)) {
      return res.status(401).json({ error: 'Invalid creator credentials' });
    }
    if (creator.role !== 'admin') {
      return res.status(403).json({ error: 'Only admins can create other admins' });
    }

    const newUser = await User.createWithPassword({ name: value.name, email: value.email, password: value.password, role: value.role });
    return res.status(201).json({ id: newUser.id, email: newUser.email, role: newUser.role });
  } catch (e) {
    // handle unique constraint / validation errors
    if (e.name === 'SequelizeUniqueConstraintError') {
      return res.status(409).json({ error: 'A user with that email already exists' });
    }
    return res.status(400).json({ error: e.message });
  }
});

module.exports = router;


