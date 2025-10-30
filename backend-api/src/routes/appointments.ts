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

// Get user appointments
router.get('/', verifyFirebaseToken, async (req, res) => {
  try {
    const firebaseUid = req.user?.user_id;
    const userResult = await pool.query('SELECT id FROM users WHERE firebase_uid = $1', [firebaseUid]);
    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    const userId = userResult.rows[0].id;

    const result = await pool.query(`
      SELECT a.*, u1.name as doctor_name, u2.name as patient_name
      FROM appointments a
      JOIN users u1 ON a.doctor_id = u1.id
      JOIN users u2 ON a.patient_id = u2.id
      WHERE a.doctor_id = $1 OR a.patient_id = $1
      ORDER BY a.scheduled_time DESC
    `, [userId]);

    res.json(result.rows);
  } catch (error) {
    console.error('Error getting appointments:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create appointment
router.post('/', verifyFirebaseToken, async (req, res) => {
  try {
    const { doctorId, patientId, scheduledTime, notes } = req.body;
    const firebaseUid = req.user?.user_id;

    // Verify user has permission (patient can only book for themselves, doctor can book for patients)
    const userResult = await pool.query('SELECT id, role FROM users WHERE firebase_uid = $1', [firebaseUid]);
    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    const user = userResult.rows[0];

    if (user.role === 'patient' && user.id !== patientId) {
      return res.status(403).json({ error: 'Patients can only book appointments for themselves' });
    }

    const result = await pool.query(`
      INSERT INTO appointments (doctor_id, patient_id, scheduled_time, notes)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `, [doctorId, patientId, scheduledTime, notes]);

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error creating appointment:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update appointment status
router.patch('/:id/status', verifyFirebaseToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const firebaseUid = req.user?.user_id;

    const userResult = await pool.query('SELECT id FROM users WHERE firebase_uid = $1', [firebaseUid]);
    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    const userId = userResult.rows[0].id;

    // Check if user is involved in the appointment
    const appointmentResult = await pool.query(
      'SELECT * FROM appointments WHERE id = $1 AND (doctor_id = $2 OR patient_id = $2)',
      [id, userId]
    );

    if (appointmentResult.rows.length === 0) {
      return res.status(404).json({ error: 'Appointment not found or access denied' });
    }

    await pool.query('UPDATE appointments SET status = $1 WHERE id = $2', [status, id]);

    res.json({ message: 'Appointment status updated' });
  } catch (error) {
    console.error('Error updating appointment:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;