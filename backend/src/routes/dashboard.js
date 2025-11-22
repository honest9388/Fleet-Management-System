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
  Telematics,
  User,
  sequelize,
} = require('../models');
const { authRequired } = require('../middleware/auth');

const router = express.Router();

// Get dashboard statistics
router.get('/stats', authRequired, async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const dateFilter = {};
    if (startDate || endDate) {
      dateFilter.date = {};
      if (startDate) dateFilter.date[Op.gte] = startDate;
      if (endDate) dateFilter.date[Op.lte] = endDate;
    }

    // Vehicle statistics
    const totalVehicles = await Vehicle.count();
    const activeVehicles = await Vehicle.count({ where: { isActive: true } });
    const inactiveVehicles = await Vehicle.count({ where: { isActive: false } });

    // Booking statistics
    const totalBookings = await Booking.count();
    const pendingBookings = await Booking.count({ where: { status: 'pending' } });
    const approvedBookings = await Booking.count({ where: { status: 'approved' } });
    const completedBookings = await Booking.count({ where: { status: 'completed' } });

    // Trip statistics
    const tripFilter = { ...dateFilter };
    const totalTrips = await Trip.count(tripFilter);
    const totalDistance = await Trip.sum('distanceKm', tripFilter) || 0;
    const totalFuel = await Trip.sum('fuelLiters', tripFilter) || 0;

    // Cost statistics
    const costFilter = { ...dateFilter };
    const totalCosts = await Cost.sum('amountZmw', costFilter) || 0;
    const fuelCosts = await Cost.sum('amountZmw', {
      ...costFilter,
      category: 'fuel',
    }) || 0;
    const maintenanceCosts = await Cost.sum('amountZmw', {
      ...costFilter,
      category: 'maintenance',
    }) || 0;

    // Maintenance statistics
    const maintenanceFilter = { ...dateFilter };
    const pendingMaintenance = await Maintenance.count({
      ...maintenanceFilter,
      type: 'service',
    });

    // Compliance statistics
    const activeCompliance = await Compliance.count({
      where: { status: 'active' },
    });
    const criticalCompliance = await Compliance.count({
      where: { status: 'active', severity: 'critical' },
    });

    // Inspection statistics
    const inspectionFilter = { ...dateFilter };
    const totalInspections = await Inspection.count(inspectionFilter);
    const failedInspections = await Inspection.count({
      ...inspectionFilter,
      status: 'failed',
    });

    // User statistics
    const totalUsers = await User.count();
    const activeUsers = await User.count({ where: { isActive: true } });
    const drivers = await User.count({ where: { role: 'driver' } });

    res.json({
      vehicles: {
        total: totalVehicles,
        active: activeVehicles,
        inactive: inactiveVehicles,
      },
      bookings: {
        total: totalBookings,
        pending: pendingBookings,
        approved: approvedBookings,
        completed: completedBookings,
      },
      trips: {
        total: totalTrips,
        totalDistance: parseFloat(totalDistance),
        totalFuel: parseFloat(totalFuel),
        averageFuelEfficiency: totalFuel > 0
          ? (parseFloat(totalDistance) / parseFloat(totalFuel)).toFixed(2)
          : 0,
      },
      costs: {
        total: parseFloat(totalCosts),
        fuel: parseFloat(fuelCosts),
        maintenance: parseFloat(maintenanceCosts),
        other: parseFloat(totalCosts) - parseFloat(fuelCosts) - parseFloat(maintenanceCosts),
      },
      maintenance: {
        pending: pendingMaintenance,
      },
      compliance: {
        active: activeCompliance,
        critical: criticalCompliance,
      },
      inspections: {
        total: totalInspections,
        failed: failedInspections,
        passRate: totalInspections > 0
          ? (((totalInspections - failedInspections) / totalInspections) * 100).toFixed(2)
          : 100,
      },
      users: {
        total: totalUsers,
        active: activeUsers,
        drivers: drivers,
      },
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get vehicle utilization
router.get('/vehicle-utilization', authRequired, async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const dateFilter = {};
    if (startDate || endDate) {
      dateFilter.date = {};
      if (startDate) dateFilter.date[Op.gte] = startDate;
      if (endDate) dateFilter.date[Op.lte] = endDate;
    }

    // To avoid ONLY_FULL_GROUP_BY errors caused by joining and aggregating
    // across associations, run separate grouped queries for trips and bookings
    // and then merge results into the vehicle list.
    const vehicles = await Vehicle.findAll({ attributes: ['id', 'plateNumber', 'make', 'model'] });

    // Trips aggregated by vehicleId
    const tripWhere = dateFilter.date ? { where: dateFilter } : {};
    const tripsAgg = await Trip.findAll({
      attributes: [
        'vehicleId',
        [sequelize.fn('COUNT', sequelize.col('id')), 'tripCount'],
        [sequelize.fn('SUM', sequelize.col('distanceKm')), 'totalDistance'],
        [sequelize.fn('SUM', sequelize.col('fuelLiters')), 'totalFuel'],
      ],
      ...(tripWhere.where ? { where: tripWhere.where } : {}),
      group: ['vehicleId'],
    });

    // Bookings aggregated by vehicleId
    const bookingsAgg = await Booking.findAll({
      attributes: [
        'vehicleId',
        [sequelize.fn('COUNT', sequelize.col('id')), 'bookingCount'],
      ],
      group: ['vehicleId'],
    });

    const tripsMap = new Map();
    for (const t of tripsAgg) {
      tripsMap.set(t.vehicleId, {
        tripCount: parseInt(t.dataValues.tripCount || 0),
        totalDistance: parseFloat(t.dataValues.totalDistance || 0),
        totalFuel: parseFloat(t.dataValues.totalFuel || 0),
      });
    }

    const bookingsMap = new Map();
    for (const b of bookingsAgg) {
      bookingsMap.set(b.vehicleId, {
        bookingCount: parseInt(b.dataValues.bookingCount || 0),
      });
    }

    const utilization = vehicles.map(v => {
      const t = tripsMap.get(v.id) || {};
      const b = bookingsMap.get(v.id) || {};
      return {
        vehicleId: v.id,
        plateNumber: v.plateNumber,
        make: v.make,
        model: v.model,
        tripCount: t.tripCount || 0,
        bookingCount: b.bookingCount || 0,
        totalDistance: t.totalDistance || 0,
        totalFuel: t.totalFuel || 0,
      };
    });

    res.json(utilization);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get cost breakdown by project
router.get('/costs-by-project', authRequired, async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const where = {};
    if (startDate || endDate) {
      where.date = {};
      if (startDate) where.date[Op.gte] = startDate;
      if (endDate) where.date[Op.lte] = endDate;
    }

    const costs = await Cost.findAll({
      attributes: [
        'projectCode',
        'costCenter',
        [sequelize.fn('SUM', sequelize.col('amountZmw')), 'totalAmount'],
        [sequelize.fn('COUNT', sequelize.col('id')), 'count'],
      ],
      where,
      group: ['projectCode', 'costCenter'],
      order: [[sequelize.fn('SUM', sequelize.col('amountZmw')), 'DESC']],
    });

    const breakdown = costs.map(cost => ({
      projectCode: cost.projectCode,
      costCenter: cost.costCenter,
      totalAmount: parseFloat(cost.dataValues.totalAmount || 0),
      count: parseInt(cost.dataValues.count || 0),
    }));

    res.json(breakdown);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get recent activity
router.get('/recent-activity', authRequired, async (req, res) => {
  try {
    const limit = parseInt(req.query.limit || 20);

    const [recentBookings, recentTrips, recentMaintenance, recentInspections] = await Promise.all([
      Booking.findAll({
        limit,
        order: [['createdAt', 'DESC']],
        include: [
          { model: Vehicle, attributes: ['id', 'plateNumber'] },
          { model: User, attributes: ['id', 'name'] },
        ],
      }),
      Trip.findAll({
        limit,
        order: [['createdAt', 'DESC']],
        include: [
          { model: Vehicle, attributes: ['id', 'plateNumber'] },
        ],
      }),
      Maintenance.findAll({
        limit,
        order: [['createdAt', 'DESC']],
        include: [
          { model: Vehicle, attributes: ['id', 'plateNumber'] },
        ],
      }),
      Inspection.findAll({
        limit,
        order: [['createdAt', 'DESC']],
        include: [
          { model: Vehicle, attributes: ['id', 'plateNumber'] },
        ],
      }),
    ]);

    const activities = [
      ...recentBookings.map(b => ({
        type: 'booking',
        id: b.id,
        vehicle: b.Vehicle?.plateNumber,
        user: b.User?.name,
        status: b.status,
        date: b.createdAt,
      })),
      ...recentTrips.map(t => ({
        type: 'trip',
        id: t.id,
        vehicle: t.Vehicle?.plateNumber,
        distance: t.distanceKm,
        date: t.createdAt,
      })),
      ...recentMaintenance.map(m => ({
        type: 'maintenance',
        id: m.id,
        vehicle: m.Vehicle?.plateNumber,
        type: m.type,
        date: m.createdAt,
      })),
      ...recentInspections.map(i => ({
        type: 'inspection',
        id: i.id,
        vehicle: i.Vehicle?.plateNumber,
        status: i.status,
        date: i.createdAt,
      })),
    ].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, limit);

    res.json(activities);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;

