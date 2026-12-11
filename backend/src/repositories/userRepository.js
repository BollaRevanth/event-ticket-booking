const pool = require('../db/pool');

async function createUser({ name, email, passwordHash }) {
  const { rows: [user] } = await pool.query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, 'USER')
     RETURNING id, name, email, role`,
    [name, email, passwordHash],
  );
  return user;
}

async function findByEmail(email) {
  const { rows: [user] } = await pool.query(
    'SELECT id, name, email, role, password_hash FROM users WHERE email = $1',
    [email],
  );
  return user;
}

async function findById(id) {
  const { rows: [user] } = await pool.query(
    'SELECT id, name, email, role FROM users WHERE id = $1',
    [id],
  );
  return user;
}

module.exports = { createUser, findByEmail, findById };
