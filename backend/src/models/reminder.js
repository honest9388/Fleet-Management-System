'use strict';

const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Reminder = sequelize.define('Reminder', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    vehicleId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    type: { type: DataTypes.STRING(64), allowNull: false }, // e.g. license_expiry, insurance_expiry, maintenance
    message: { type: DataTypes.STRING(512), allowNull: true },
    dueDate: { type: DataTypes.DATE, allowNull: true },
    status: { type: DataTypes.STRING(32), allowNull: true }, // critical, warning, upcoming
    sentAt: { type: DataTypes.DATE, allowNull: true },
  }, {
    tableName: 'reminders',
    timestamps: true,
  });

  return Reminder;
};
