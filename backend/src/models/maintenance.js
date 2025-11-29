'use strict';

const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Maintenance = sequelize.define('Maintenance', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    vehicleId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    date: { type: DataTypes.DATEONLY, allowNull: false },
    type: { type: DataTypes.ENUM('service', 'repair', 'inspection', 'license', 'insurance'), allowNull: false },
    notes: { type: DataTypes.STRING(1024), allowNull: true },
    costZmw: { type: DataTypes.DECIMAL(12,2), allowNull: true },
    receiptUrl: { type: DataTypes.STRING(255), allowNull: true },
    // New fields for scheduling, tracking and multiple attachments
    status: { type: DataTypes.ENUM('scheduled', 'completed', 'cancelled'), allowNull: false, defaultValue: 'completed' },
    scheduledFor: { type: DataTypes.DATEONLY, allowNull: true },
    projectCode: { type: DataTypes.STRING(64), allowNull: true },
    costCenter: { type: DataTypes.STRING(64), allowNull: true },
    attachments: { type: DataTypes.JSON, allowNull: true },
  }, {
    tableName: 'maintenance',
    timestamps: true,
  });

  return Maintenance;
};


