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

// Get prescriptions for user
router.get('/', verifyFirebaseToken, async (req, res) => {
  try {
    const firebaseUid = req.user?.user_id;
    const userResult = await pool.query('SELECT id, role FROM users WHERE firebase_uid = $1', [firebaseUid]);
    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    const user = userResult.rows[0];

    let query;
    let params;

    if (user.role === 'doctor') {
      // Doctors see prescriptions they created
      query = 'SELECT * FROM prescriptions WHERE doctor_id = $1 ORDER BY created_at DESC';
      params = [user.id];
    } else {
      // Patients see their prescriptions
      query = 'SELECT * FROM prescriptions WHERE patient_id = $1 ORDER BY created_at DESC';
      params = [user.id];
    }

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Error getting prescriptions:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create prescription (doctor only)
router.post('/', verifyFirebaseToken, async (req, res) => {
  try {
    const { patientId, meds, validFrom, validTo } = req.body;
    const firebaseUid = req.user?.user_id;

    const userResult = await pool.query('SELECT id, role FROM users WHERE firebase_uid = $1', [firebaseUid]);
    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    const user = userResult.rows[0];

    if (user.role !== 'doctor') {
      return res.status(403).json({ error: 'Only doctors can create prescriptions' });
    }

    const result = await pool.query(`
      INSERT INTO prescriptions (doctor_id, patient_id, meds, valid_from, valid_to)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `, [user.id, patientId, JSON.stringify(meds), validFrom, validTo]);

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error creating prescription:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update prescription
router.patch('/:id', verifyFirebaseToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { meds, validFrom, validTo } = req.body;
    const firebaseUid = req.user?.user_id;

    const userResult = await pool.query('SELECT id, role FROM users WHERE firebase_uid = $1', [firebaseUid]);
    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    const user = userResult.rows[0];

    // Check if user owns this prescription (doctor who created it)
    const prescriptionResult = await pool.query(
      'SELECT * FROM prescriptions WHERE id = $1 AND doctor_id = $2',
      [id, user.id]
    );

    if (prescriptionResult.rows.length === 0) {
      return res.status(404).json({ error: 'Prescription not found or access denied' });
    }

    await pool.query(`
      UPDATE prescriptions
      SET meds = $1, valid_from = $2, valid_to = $3
      WHERE id = $4
    `, [JSON.stringify(meds), validFrom, validTo, id]);

    res.json({ message: 'Prescription updated' });
  } catch (error) {
    console.error('Error updating prescription:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;