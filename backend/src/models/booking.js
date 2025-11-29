'use strict';

const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Booking = sequelize.define('Booking', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    vehicleId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    userId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    startDate: { type: DataTypes.DATE, allowNull: false },
    endDate: { type: DataTypes.DATE, allowNull: false },
    purpose: { type: DataTypes.STRING(255), allowNull: true },
    projectCode: { type: DataTypes.STRING(64), allowNull: true },
    costCenter: { type: DataTypes.STRING(64), allowNull: true },
    department: { type: DataTypes.STRING(64), allowNull: true },
    status: { type: DataTypes.ENUM('pending', 'approved', 'rejected', 'completed'), defaultValue: 'pending' },
    approverId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    approvedAt: { type: DataTypes.DATE, allowNull: true },
    approvalNote: { type: DataTypes.STRING(255), allowNull: true },
  }, {
    tableName: 'bookings',
    timestamps: true,
  });

  return Booking;
};


