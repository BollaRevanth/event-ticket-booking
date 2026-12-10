const { Pool } = require('pg');
const { DATABASE_URL } = require('../config/env');

const pool = new Pool({ connectionString: DATABASE_URL });

pool.on('error', (error) => {
  console.error('An idle PostgreSQL connection failed:', error.message);
});

module.exports = pool;
