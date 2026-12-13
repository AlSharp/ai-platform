import jwt from 'jsonwebtoken';
import pool from '../db.js';

const verifyJWT = async (req, res, next) => {
  const authHeader = req.headers['authorization'];

  if (!authHeader) return res.status(400).json({
    success: false,
    message: 'Missing Headers',
    error_code: 1001, 
    data: {}
  });

  const [scheme, token, ...extra] = authHeader.split(' ');

  if (scheme !== 'Bearer' || !token || extra.length) {
    return res.status(401).json({
      success: false,
      message: 'Unauthorized',
      error_code: 1101, 
      data: {}
    });
  }

  let decoded;

  try {
    decoded = jwt.verify(
      token,
      process.env.ACCESS_TOKEN_SECRET,
      { algorithms: ['HS256'] }
    );

    if (
      typeof decoded !== 'object' ||
      decoded.type !== 'access' ||
      !decoded.userId ||
      !decoded.sessionId ||
      !decoded.role
    ) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized',
        error_code: 1101, 
        data: {}
      });
    }
  } catch (error) {
    console.log('JWT verification error: ', error);
    return res.status(500).json({
      success: false,
      message: 'Could not verify jwt token',
      error_code: 1003,
      data: {}
    })
  }

  try {
    const result = await pool.query(
      `SELECT
         u.id AS user_id,
         u.role,
         s.id AS session_id
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.id = $1
         AND s.user_id = $2
         AND s.revoked_at IS NULL
         AND s.expires_at > now()
         AND u.is_active = TRUE`,
      [decoded.sessionId, decoded.userId]
    );

    const session = result.rows[0];

    if (!session) {
      return res.sendStatus(401);
    }

    req.user = {
      userId: session.user_id,
      sessionId: session.session_id,
      role: session.role
    };

    next();
  } catch (error) {
    console.error('Session verification error:', error);
    return res.status(500).json({
      success: false,
      message: 'Could not verify session',
      error_code: 1003,
      data: {}
    })
  }
}

export default verifyJWT;