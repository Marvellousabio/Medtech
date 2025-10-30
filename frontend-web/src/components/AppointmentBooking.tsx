import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import './AppointmentBooking.css';

interface Doctor {
  id: string;
  name: string;
  email: string;
}

const AppointmentBooking: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { user, userProfile } = useAuth();
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [selectedDoctor, setSelectedDoctor] = useState('');
  const [scheduledTime, setScheduledTime] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    // Load available doctors
    const loadDoctors = async () => {
      try {
        // In a real app, you'd have an endpoint to get doctors
        // For MVP, we'll simulate with sample data
        setDoctors([
          { id: 'doctor-1', name: 'Dr. John Smith', email: 'john@example.com' },
          { id: 'doctor-2', name: 'Dr. Jane Doe', email: 'jane@example.com' },
        ]);
      } catch (error) {
        console.error('Error loading doctors:', error);
      }
    };

    loadDoctors();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDoctor || !scheduledTime) {
      setError('Please fill in all required fields');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const idToken = await user?.getIdToken();
      await axios.post(`${process.env.REACT_APP_API_BASE_URL}/appointments`, {
        doctorId: selectedDoctor,
        patientId: userProfile?.id,
        scheduledTime,
        notes
      }, {
        headers: { Authorization: `Bearer ${idToken}` }
      });

      onClose();
    } catch (error: any) {
      setError(error.response?.data?.error || 'Failed to book appointment');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="appointment-booking-overlay">
      <div className="appointment-booking-modal">
        <div className="modal-header">
          <h2>Book Appointment</h2>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>

        {error && <div className="error-message">{error}</div>}

        <form onSubmit={handleSubmit} className="booking-form">
          <div className="form-group">
            <label htmlFor="doctor">Select Doctor</label>
            <select
              id="doctor"
              value={selectedDoctor}
              onChange={(e) => setSelectedDoctor(e.target.value)}
              required
            >
              <option value="">Choose a doctor...</option>
              {doctors.map((doctor) => (
                <option key={doctor.id} value={doctor.id}>
                  {doctor.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="datetime">Appointment Date & Time</label>
            <input
              type="datetime-local"
              id="datetime"
              value={scheduledTime}
              onChange={(e) => setScheduledTime(e.target.value)}
              min={new Date().toISOString().slice(0, 16)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="notes">Notes (Optional)</label>
            <textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Describe your symptoms or reason for visit..."
              rows={4}
            />
          </div>

          <div className="form-actions">
            <button type="button" className="cancel-btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="book-btn" disabled={loading}>
              {loading ? 'Booking...' : 'Book Appointment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AppointmentBooking;