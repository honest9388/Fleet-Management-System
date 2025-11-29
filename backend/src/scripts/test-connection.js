'use strict';

const { sequelize } = require('../models');

(async () => {
  try {
    await sequelize.authenticate();
    console.log('✅ Database connection OK');
    process.exit(0);
  } catch (e) {
    console.error('❌ Database connection failed');
    console.error(e.message);
    process.exit(1);
  }
})();







