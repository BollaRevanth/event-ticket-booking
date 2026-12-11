const pool = require('./pool');

async function withTransaction(callback) {
  const client = await pool.connect();
  let rollbackFailure;

  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch (rollbackError) {
      rollbackFailure = rollbackError;
      throw new AggregateError([error, rollbackError], 'Transaction rollback failed');
    }
    throw error;
  } finally {
    client.release(rollbackFailure);
  }
}

module.exports = withTransaction;
