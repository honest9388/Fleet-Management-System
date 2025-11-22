'use strict';

const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Inspection = sequelize.define('Inspection', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    vehicleId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    tripId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    date: { type: DataTypes.DATEONLY, allowNull: false },
    type: { type: DataTypes.ENUM('pre-trip', 'post-trip', 'periodic', 'incident'), allowNull: false, defaultValue: 'pre-trip' },
    inspectorId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    odometerKm: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    status: { type: DataTypes.ENUM('passed', 'failed', 'conditional'), allowNull: false, defaultValue: 'passed' },
    notes: { type: DataTypes.TEXT, allowNull: true },
    issues: { type: DataTypes.JSON, allowNull: true }, // Array of issues found
    photos: { type: DataTypes.JSON, allowNull: true }, // Array of photo URLs
    videos: { type: DataTypes.JSON, allowNull: true }, // Array of video URLs
  }, {
    tableName: 'inspections',
    timestamps: true,
  });

  return Inspection;
};

