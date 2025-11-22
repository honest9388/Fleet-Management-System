'use strict';

const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Cost = sequelize.define('Cost', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    vehicleId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    date: { type: DataTypes.DATEONLY, allowNull: false },
    category: { type: DataTypes.ENUM('fuel', 'maintenance', 'toll', 'parking', 'other'), allowNull: false },
    amountZmw: { type: DataTypes.DECIMAL(12,2), allowNull: false },
    notes: { type: DataTypes.STRING(255), allowNull: true },
    projectCode: { type: DataTypes.STRING(64), allowNull: true },
    costCenter: { type: DataTypes.STRING(64), allowNull: true },
    receiptUrl: { type: DataTypes.STRING(255), allowNull: true },
  }, {
    tableName: 'costs',
    timestamps: true,
  });

  return Cost;
};


