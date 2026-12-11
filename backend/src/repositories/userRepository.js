const pool = require('../db/pool');

const publicUserColumns = 'id, name, email, role';

async function createUser({ name, email, passwordHash }) {
  const { rows: [user] } = await pool.query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, 'USER')
     RETURNING ${publicUserColumns}`,
    [name, email, passwordHash],
  );
  return user;
}

async function findByEmail(email) {
  const { rows: [user] } = await pool.query(
    `SELECT ${publicUserColumns}, password_hash AS "passwordHash" FROM users WHERE email = $1`,
    [email],
  );
  return user;
}

async function findById(id) {
  const { rows: [user] } = await pool.query(
    `SELECT ${publicUserColumns} FROM users WHERE id = $1`,
    [id],
  );
  return user;
}

module.exports = { createUser, findByEmail, findById };
