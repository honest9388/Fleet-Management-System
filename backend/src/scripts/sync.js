'use strict';

const { sequelize } = require('../models');

(async () => {
  try {
    await sequelize.authenticate();
    console.log('🔌 Connected. Running schema sync...');
    await sequelize.sync({ alter: true });
    console.log('✅ Schema synchronized');
    process.exit(0);
  } catch (e) {
    console.error('❌ Sync failed');
    console.error(e.message);
    process.exit(1);
  }
})();







