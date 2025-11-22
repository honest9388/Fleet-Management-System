'use strict';

const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Vehicle = sequelize.define('Vehicle', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    plateNumber: { type: DataTypes.STRING(32), allowNull: false, unique: true },
    make: { type: DataTypes.STRING(64), allowNull: false },
    model: { type: DataTypes.STRING(64), allowNull: false },
    year: { type: DataTypes.INTEGER, allowNull: true },
    fuelType: { type: DataTypes.ENUM('petrol', 'diesel', 'hybrid', 'electric'), allowNull: true },
    odometerKm: { type: DataTypes.INTEGER.UNSIGNED, defaultValue: 0 },
    licenseExpiry: { type: DataTypes.DATEONLY, allowNull: true },
    insuranceExpiry: { type: DataTypes.DATEONLY, allowNull: true },
    isActive: { type: DataTypes.BOOLEAN, defaultValue: true },
  }, {
    tableName: 'vehicles',
    timestamps: true,
  });

  return Vehicle;
};


