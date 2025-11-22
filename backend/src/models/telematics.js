'use strict';

const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Telematics = sequelize.define('Telematics', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    vehicleId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    tripId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    timestamp: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    latitude: { type: DataTypes.DECIMAL(10, 8), allowNull: false },
    longitude: { type: DataTypes.DECIMAL(11, 8), allowNull: false },
    speed: { type: DataTypes.DECIMAL(6, 2), allowNull: true }, // km/h
    heading: { type: DataTypes.DECIMAL(5, 2), allowNull: true }, // degrees
    altitude: { type: DataTypes.DECIMAL(8, 2), allowNull: true }, // meters
    fuelLevel: { type: DataTypes.DECIMAL(5, 2), allowNull: true }, // percentage
    engineRpm: { type: DataTypes.INTEGER, allowNull: true },
    engineTemp: { type: DataTypes.DECIMAL(5, 2), allowNull: true }, // celsius
    batteryVoltage: { type: DataTypes.DECIMAL(4, 2), allowNull: true },
    odometerKm: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    eventType: { type: DataTypes.ENUM('location', 'ignition_on', 'ignition_off', 'speed_alert', 'geofence', 'maintenance_reminder'), allowNull: true },
    metadata: { type: DataTypes.JSON, allowNull: true }, // Additional data
  }, {
    tableName: 'telematics',
    timestamps: true,
    indexes: [
      { fields: ['vehicleId', 'timestamp'] },
      { fields: ['tripId'] },
    ],
  });

  return Telematics;
};

