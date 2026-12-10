const { PORT } = require('./config/env');
const pool = require('./db/pool');
const app = require('./app');

const server = app.listen(PORT, () => {
  console.log(`API listening on port ${PORT}`);
});

let shuttingDown = false;

function shutdown() {
  if (shuttingDown) {
    return;
  }

  shuttingDown = true;
  server.close(async (error) => {
    try {
      await pool.end();
      if (error) {
        throw error;
      }
    } catch (shutdownError) {
      console.error('Shutdown failed:', shutdownError.message);
      process.exitCode = 1;
    }
  });
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
