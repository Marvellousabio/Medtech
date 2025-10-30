import express from 'express';
import jwt from 'jsonwebtoken';
import { pool } from '../index';

declare global {
  namespace Express {
    interface Request {
      user?: any;
    }
  }
}

const router = express.Router();

// Middleware to verify Firebase JWT
const verifyFirebaseToken = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' });
  }

  const token = authHeader.substring(7);
  try {
    // In production, verify with Firebase Admin SDK
    // For MVP, we'll trust the token and extract user info
    const decoded = jwt.decode(token) as any;
    if (!decoded || !decoded.user_id) {
      return res.status(401).json({ error: 'Invalid token' });
    }
    req.user = decoded;
    next();
  } catch (error) {
    res.status(401).json({ error: 'Token verification failed' });
  }
};

// Register/Login user (sync with Firebase)
router.post('/sync-user', verifyFirebaseToken, async (req, res) => {
  try {
    const { name, email, role } = req.body;
    const firebaseUid = req.user?.user_id;

    if (!firebaseUid || !email) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Check if user exists
    const existingUser = await pool.query(
      'SELECT id FROM users WHERE firebase_uid = $1',
      [firebaseUid]
    );

    if (existingUser.rows.length > 0) {
      // Update user info
      await pool.query(
        'UPDATE users SET name = $1, email = $2, role = $3 WHERE firebase_uid = $4',
        [name, email, role || 'patient', firebaseUid]
      );
      return res.json({ message: 'User updated', userId: existingUser.rows[0].id });
    }

    // Create new user
    const result = await pool.query(
      'INSERT INTO users (name, email, role, firebase_uid) VALUES ($1, $2, $3, $4) RETURNING id',
      [name, email, role || 'patient', firebaseUid]
    );

    res.status(201).json({ message: 'User created', userId: result.rows[0].id });
  } catch (error) {
    console.error('Error syncing user:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get user profile
router.get('/profile', verifyFirebaseToken, async (req, res) => {
  try {
    const firebaseUid = req.user?.user_id;
    const result = await pool.query(
      'SELECT id, name, email, role FROM users WHERE firebase_uid = $1',
      [firebaseUid]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error getting profile:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;