import express from 'express';
import pool from '../../db.js';
const router = express.Router();

router.post('/logout', async (req, res) => {
  const { userId, sessionId } = req.user;

  try {
    await pool.query(
      `UPDATE sessions
       SET revoked_at = now()
       WHERE id = $1
         AND user_id = $2
         AND revoked_at IS NULL`,
      [sessionId, userId]
    );

    res.clearCookie('jwt', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/api'
    });

    return res.status(200).json({
      success: true,
      message: `User has been successfully logged out`,
      data: {}
    });
  } catch (error) {
    console.error('Logout error:', error);
    return res.status(500).json({
      success: false,
      message: 'App Server Error, please contact the admin',
      error_code: 1000,
      data: {}
    });
  }
})

export default router;