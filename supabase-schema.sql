-- MedTrack Database Schema for Supabase PostgreSQL

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    role TEXT CHECK (role IN ('patient', 'doctor', 'admin')) DEFAULT 'patient',
    firebase_uid TEXT UNIQUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Appointments table
CREATE TABLE appointments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    doctor_id UUID REFERENCES users(id) ON DELETE CASCADE,
    patient_id UUID REFERENCES users(id) ON DELETE CASCADE,
    scheduled_time TIMESTAMP WITH TIME ZONE NOT NULL,
    status TEXT DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'completed', 'cancelled')),
    notes TEXT, -- Will be encrypted client-side
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Consultations table
CREATE TABLE consultations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    appointment_id UUID REFERENCES appointments(id) ON DELETE CASCADE,
    doctor_notes TEXT, -- Will be encrypted client-side
    prescription_id UUID REFERENCES prescriptions(id),
    recording_url TEXT, -- Future: encrypted storage URL
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Prescriptions table
CREATE TABLE prescriptions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    doctor_id UUID REFERENCES users(id) ON DELETE CASCADE,
    patient_id UUID REFERENCES users(id) ON DELETE CASCADE,
    meds JSONB, -- Will be encrypted client-side JSON
    valid_from DATE,
    valid_to DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Audit Logs table
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action TEXT NOT NULL, -- e.g., 'read', 'write', 'login'
    resource_type TEXT, -- e.g., 'appointment', 'prescription', 'user'
    resource_id UUID,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    ip TEXT,
    reason TEXT
);

-- Indexes for performance
CREATE INDEX idx_appointments_doctor_id ON appointments(doctor_id);
CREATE INDEX idx_appointments_patient_id ON appointments(patient_id);
CREATE INDEX idx_appointments_scheduled_time ON appointments(scheduled_time);
CREATE INDEX idx_appointments_status ON appointments(status);

CREATE INDEX idx_consultations_appointment_id ON consultations(appointment_id);

CREATE INDEX idx_prescriptions_doctor_id ON prescriptions(doctor_id);
CREATE INDEX idx_prescriptions_patient_id ON prescriptions(patient_id);

CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_timestamp ON audit_logs(timestamp);
CREATE INDEX idx_audit_logs_resource_type ON audit_logs(resource_type);

-- Row Level Security (RLS) policies
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE consultations ENABLE ROW LEVEL SECURITY;
ALTER TABLE prescriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Users can read their own data
CREATE POLICY "Users can view own profile" ON users
    FOR SELECT USING (auth.uid()::text = firebase_uid);

-- Doctors and patients can view appointments they're involved in
CREATE POLICY "Users can view their appointments" ON appointments
    FOR SELECT USING (
        auth.uid()::text IN (
            SELECT firebase_uid FROM users WHERE id = appointments.doctor_id
            UNION
            SELECT firebase_uid FROM users WHERE id = appointments.patient_id
        )
    );

-- Doctors can create appointments for patients
CREATE POLICY "Doctors can create appointments" ON appointments
    FOR INSERT WITH CHECK (
        auth.uid()::text IN (
            SELECT firebase_uid FROM users WHERE id = doctor_id AND role = 'doctor'
        )
    );

-- Patients can create appointments for themselves
CREATE POLICY "Patients can create own appointments" ON appointments
    FOR INSERT WITH CHECK (
        auth.uid()::text IN (
            SELECT firebase_uid FROM users WHERE id = patient_id AND role = 'patient'
        )
    );

-- Similar policies for consultations and prescriptions...

-- Insert sample data (optional, for testing)
-- INSERT INTO users (name, email, role, firebase_uid) VALUES
-- ('Dr. John Smith', 'john@example.com', 'doctor', 'firebase-uid-1'),
-- ('Jane Doe', 'jane@example.com', 'patient', 'firebase-uid-2');