'use strict';

const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Compliance = sequelize.define('Compliance', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    vehicleId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    driverId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    type: { type: DataTypes.ENUM('license_expiry', 'insurance_expiry', 'violation', 'accident', 'license_suspension'), allowNull: false },
    date: { type: DataTypes.DATEONLY, allowNull: false },
    expiryDate: { type: DataTypes.DATEONLY, allowNull: true },
    description: { type: DataTypes.TEXT, allowNull: true },
    severity: { type: DataTypes.ENUM('low', 'medium', 'high', 'critical'), allowNull: false, defaultValue: 'medium' },
    status: { type: DataTypes.ENUM('active', 'resolved', 'warning'), allowNull: false, defaultValue: 'active' },
    resolvedAt: { type: DataTypes.DATE, allowNull: true },
    resolvedBy: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    documents: { type: DataTypes.JSON, allowNull: true }, // Array of document URLs
  }, {
    tableName: 'compliance',
    timestamps: true,
  });

  return Compliance;
};

