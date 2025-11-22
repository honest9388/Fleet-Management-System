'use strict';

const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Trip = sequelize.define('Trip', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    vehicleId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    bookingId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    driverId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    date: { type: DataTypes.DATEONLY, allowNull: false },
    startTime: { type: DataTypes.DATE, allowNull: true },
    endTime: { type: DataTypes.DATE, allowNull: true },
    startLocation: { type: DataTypes.STRING(255), allowNull: true },
    endLocation: { type: DataTypes.STRING(255), allowNull: true },
    startOdometerKm: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    endOdometerKm: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    distanceKm: { type: DataTypes.DECIMAL(10, 2), allowNull: true }, // Calculated distance
    route: { type: DataTypes.STRING(255), allowNull: true },
    purpose: { type: DataTypes.STRING(255), allowNull: true },
    projectCode: { type: DataTypes.STRING(64), allowNull: true },
    costCenter: { type: DataTypes.STRING(64), allowNull: true },
    department: { type: DataTypes.STRING(64), allowNull: true },
    fuelLiters: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
    fuelCostZmw: { type: DataTypes.DECIMAL(12, 2), allowNull: true },
    fuelReceiptUrl: { type: DataTypes.STRING(255), allowNull: true },
    receipts: { type: DataTypes.JSON, allowNull: true }, // Array of receipt URLs
    photos: { type: DataTypes.JSON, allowNull: true }, // Array of photo URLs
    status: { type: DataTypes.ENUM('scheduled', 'in-progress', 'completed', 'cancelled'), defaultValue: 'completed' },
    notes: { type: DataTypes.TEXT, allowNull: true },
  }, {
    tableName: 'trips',
    timestamps: true,
    hooks: {
      beforeSave: (trip) => {
        // Calculate distance if start and end odometer are provided
        if (trip.startOdometerKm && trip.endOdometerKm && trip.endOdometerKm >= trip.startOdometerKm) {
          trip.distanceKm = trip.endOdometerKm - trip.startOdometerKm;
        }
      },
    },
  });

  return Trip;
};


