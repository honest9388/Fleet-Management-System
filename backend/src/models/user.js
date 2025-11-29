'use strict';

const { DataTypes } = require('sequelize');
const bcrypt = require('bcryptjs');

module.exports = (sequelize) => {
  const User = sequelize.define('User', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    name: { type: DataTypes.STRING(120), allowNull: false },
    email: { type: DataTypes.STRING(160), allowNull: false, unique: true, validate: { isEmail: true } },
    passwordHash: { type: DataTypes.STRING(120), allowNull: false },
    role: { type: DataTypes.ENUM('driver', 'admin', 'finance'), allowNull: false, defaultValue: 'driver' },
    isActive: { type: DataTypes.BOOLEAN, defaultValue: true },
  }, {
    tableName: 'users',
    timestamps: true,
    hooks: {
      // no-op placeholder for future hooks
    }
  });

  User.prototype.verifyPassword = function verifyPassword(plain) {
    return bcrypt.compareSync(plain, this.passwordHash);
  };

  User.createWithPassword = async function createWithPassword({ name, email, password, role }) {
    const passwordHash = bcrypt.hashSync(password, 10);
    return User.create({ name, email, passwordHash, role });
  };

  return User;
};


