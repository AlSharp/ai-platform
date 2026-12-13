import express from 'express';
import pool from '../../db.js';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import crypto from 'node:crypto';
const router = express.Router();

const REFRESH_TOKEN_MAX_AGE = 24 * 60 * 60 * 1000;

router.post('/login', async (req, res) => {
  const { username, password } = req.body;

  try {
    const result = await pool.query(
      "SELECT * FROM users WHERE username = $1",
      [username]
    );

    const user = result.rows[0];

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials',
        error_code: 3005, 
        data: {} 
      });
    }

    const validPassport = await bcrypt.compare(
      password,
      user.password_hash
    );

    if (!validPassport) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials',
        error_code: 3005, 
        data: {} 
      });
    }

    const sessionId = crypto.randomUUID();

    const accessToken = jwt.sign(
      {
        userId: user.id,
        sessionId,
        role: user.role,
        type: 'access'
      },
      process.env.ACCESS_TOKEN_SECRET,
      { expiresIn: '15m' }
    );

    const refreshToken = jwt.sign(
      { 
        userId: user.id,
        sessionId,
        type: 'refresh'
      },
      process.env.REFRESH_TOKEN_SECRET,
      { expiresIn: '1d' }
    );

    const refreshTokenHash = crypto
      .createHash('sha256')
      .update(refreshToken)
      .digest('hex');

    await pool.query(
      `INSERT INTO sessions (
        id,
        user_id,
        refresh_token_hash,
        expires_at
      )
      VALUES ($1, $2, $3, $4)`,
      [
        sessionId,
        user.id,
        refreshTokenHash,
        new Date(Date.now() + REFRESH_TOKEN_MAX_AGE)
      ]
    );

    res.cookie('jwt', refreshToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: true,
      maxAge: REFRESH_TOKEN_MAX_AGE,
      path: '/api'
    });

    return res.status(200).json({
      success: true,
      message: `User ${user.username} has been successfully logged in`,
      data: { accessToken, role: user.role }
    });
  }
  catch(error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: 'App Server Error, please contact the admin',
      error_code: 1000,
      data: {}
    });
  }
})

export default router;