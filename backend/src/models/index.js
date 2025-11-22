'use strict';

const { Sequelize } = require('sequelize');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config();

const sequelize = new Sequelize(
  process.env.DB_NAME || 'fleet_db',
  process.env.DB_USER || 'root',
  process.env.DB_PASSWORD || '',
  {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    dialect: 'mysql',
    logging: false,
  }
);

// Models
const User = require('./user')(sequelize);
const Vehicle = require('./vehicle')(sequelize);
const Booking = require('./booking')(sequelize);
const Trip = require('./trip')(sequelize);
const Maintenance = require('./maintenance')(sequelize);
const Cost = require('./cost')(sequelize);
const Inspection = require('./inspection')(sequelize);
const Compliance = require('./compliance')(sequelize);
const Telematics = require('./telematics')(sequelize);
const Reminder = require('./reminder')(sequelize);

// User Associations
User.hasMany(Booking, { foreignKey: 'userId' });
Booking.belongsTo(User, { foreignKey: 'userId' });
User.hasMany(Booking, { foreignKey: 'approverId', as: 'Approvals' });
Booking.belongsTo(User, { foreignKey: 'approverId', as: 'Approver' });
User.hasMany(Trip, { foreignKey: 'driverId', as: 'Trips' });
Trip.belongsTo(User, { foreignKey: 'driverId', as: 'Driver' });
User.hasMany(Inspection, { foreignKey: 'inspectorId', as: 'Inspections' });
Inspection.belongsTo(User, { foreignKey: 'inspectorId', as: 'Inspector' });
User.hasMany(Compliance, { foreignKey: 'driverId', as: 'DriverCompliance' });
Compliance.belongsTo(User, { foreignKey: 'driverId', as: 'Driver' });
User.hasMany(Compliance, { foreignKey: 'resolvedBy', as: 'ResolvedCompliance' });
Compliance.belongsTo(User, { foreignKey: 'resolvedBy', as: 'Resolver' });

// Vehicle Associations
Vehicle.hasMany(Booking, { foreignKey: 'vehicleId' });
Booking.belongsTo(Vehicle, { foreignKey: 'vehicleId' });
Vehicle.hasMany(Trip, { foreignKey: 'vehicleId' });
Trip.belongsTo(Vehicle, { foreignKey: 'vehicleId' });
Vehicle.hasMany(Maintenance, { foreignKey: 'vehicleId' });
Maintenance.belongsTo(Vehicle, { foreignKey: 'vehicleId' });
Vehicle.hasMany(Cost, { foreignKey: 'vehicleId' });
Cost.belongsTo(Vehicle, { foreignKey: 'vehicleId' });
Vehicle.hasMany(Inspection, { foreignKey: 'vehicleId' });
Inspection.belongsTo(Vehicle, { foreignKey: 'vehicleId' });
Vehicle.hasMany(Compliance, { foreignKey: 'vehicleId' });
Compliance.belongsTo(Vehicle, { foreignKey: 'vehicleId' });
Vehicle.hasMany(Telematics, { foreignKey: 'vehicleId' });
Telematics.belongsTo(Vehicle, { foreignKey: 'vehicleId' });
// Reminders
Vehicle.hasMany(Reminder, { foreignKey: 'vehicleId' });
Reminder.belongsTo(Vehicle, { foreignKey: 'vehicleId' });

// Booking Associations
Booking.hasMany(Trip, { foreignKey: 'bookingId' });
Trip.belongsTo(Booking, { foreignKey: 'bookingId' });

// Trip Associations
Trip.hasMany(Inspection, { foreignKey: 'tripId' });
Inspection.belongsTo(Trip, { foreignKey: 'tripId' });
Trip.hasMany(Telematics, { foreignKey: 'tripId' });
Telematics.belongsTo(Trip, { foreignKey: 'tripId' });

module.exports = {
  sequelize,
  User,
  Vehicle,
  Booking,
  Trip,
  Maintenance,
  Cost,
  Inspection,
  Compliance,
  Telematics,
  Reminder,
};


