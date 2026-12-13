import express from 'express';
import pool from '../../db.js';
import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
const router = express.Router();

const REFRESH_TOKEN_MAX_AGE = 24 * 60 * 60 * 1000;

router.post('/refresh-token', async (req, res) => {
  const refreshToken = req.cookies?.jwt;

  if (!refreshToken) return res.status(400).json({
    success: false,
    message: 'Missing Parameters',
    error_code: 1002, 
    data: {} 
  });

  let decoded;

  try {
    decoded = jwt.verify(
      refreshToken,
      process.env.REFRESH_TOKEN_SECRET,
      { algorithms: ['HS256'] }
    );
  } catch {
    return res.status(500).json({
      success: false,
      message: 'App Server Error, please contact the admin',
      error_code: 1000,
      data: {}
    });
  }

  if (
    typeof decoded !== 'object' ||
    decoded.type !== 'refresh' ||
    !decoded.userId ||
    !decoded.sessionId
  ) {
    return res.status(401).json({
      success: false,
      message: 'Unauthorized',
      error_code: 1101,
      data: {}
    });
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const result = await client.query(
      `SELECT
         s.id,
         s.refresh_token_hash,
         u.id AS user_id,
         u.username,
         u.role
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.id = $1
         AND s.user_id = $2
         AND s.revoked_at IS NULL
         AND s.expires_at > now()
         AND u.is_active = TRUE
       FOR UPDATE OF s`,
      [decoded.sessionId, decoded.userId]
    );

    const session = result.rows[0];

    if (!session) {
      await client.query('ROLLBACK');
      return res.status(401).json({
        success: false,
        message: 'Unauthorized',
        error_code: 1101,
        data: {}
      });
    }

    const tokenHash = crypto
      .createHash('sha256')
      .update(refreshToken)
      .digest('hex');

    if (tokenHash !== session.refresh_token_hash) {
      await client.query(
        `UPDATE sessions
         SET revoked_at = now()
         WHERE id = $1`,
        [session.id]
      );

      await client.query('COMMIT');
      return res.status(401).json({
        success: false,
        message: 'Unauthorized',
        error_code: 1101,
        data: {}
      });
    }

    const newRefreshToken = jwt.sign(
      {
        userId: session.user_id,
        sessionId: session.id,
        type: 'refresh',
        nonce: crypto.randomUUID()
      },
      process.env.REFRESH_TOKEN_SECRET,
      { expiresIn: '1d' }
    );

    const newTokenHash = crypto
      .createHash('sha256')
      .update(newRefreshToken)
      .digest('hex');

    await client.query(
      `UPDATE sessions
       SET refresh_token_hash = $1,
           expires_at = $2
       WHERE id = $3`,
      [
        newTokenHash,
        new Date(Date.now() + REFRESH_TOKEN_MAX_AGE),
        session.id
      ]
    );

    await client.query('COMMIT');

    const accessToken = jwt.sign(
      {
        userId: session.user_id,
        sessionId: session.id,
        role: session.role,
        type: 'access'
      },
      process.env.ACCESS_TOKEN_SECRET,
      { expiresIn: '15m' }
    );

    res.cookie('jwt', newRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/api',
      maxAge: REFRESH_TOKEN_MAX_AGE
    });

    return res.status(200).json({
      success: true,
      data: {
        accessToken,
        role: session.role
      }
    });
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('Refresh token error:', error);
    return res.status(500).json({
      success: false,
      message: 'App Server Error, please contact the admin',
      error_code: 1000,
      data: {}
    });
  } finally {
    client.release();
  }
})

export default router;