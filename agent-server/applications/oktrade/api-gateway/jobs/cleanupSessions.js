import pool from '../db.js';

export default  async function cleanupSessions() {
  try {
    const result = await pool.query(`
      DELETE FROM sessions
      WHERE
        expires_at < now() - INTERVAL '7 days'
        OR revoked_at < now() - INTERVAL '7 days'
    `);

    console.log(
      `Session cleanup: ${result.rowCount} sessions deleted`
    );
  } catch (error) {
    console.error('Session cleanup failed:', error);
  }
};