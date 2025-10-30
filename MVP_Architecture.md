# MedTrack MVP Architecture & Design Document

## Overview
MedTrack is a telemedicine & health management system enabling secure doctor-patient video calls, chat, appointment scheduling, and basic health records. The MVP focuses on zero-cost launch using free-tier tools, open-source stacks, and freemium services to minimize infrastructure costs while providing a scalable foundation.

**MVP Objective:** Launch a working telemedicine app (Web + Mobile) for patient-doctor interactions including registration, appointments, realtime chat, 1:1 video calls, health notes, and notifications. Prepare a presale/marketing landing page for funding.

**Target Users:** 10,000+ (within free tiers initially)

## High-Level System Architecture

```mermaid
graph TB
    subgraph "Client Layer"
        A[React Web Dashboard<br/>Doctors/Admins]
        B[React Native Expo App<br/>Patients & Doctors]
    end

    subgraph "Authentication & Realtime"
        C[Firebase Auth<br/>JWT Tokens, Roles]
        D[Firestore<br/>Chat, Presence, Scheduling]
    end

    subgraph "API & Backend"
        E[Node.js Express API<br/>Railway Free Tier<br/>Appointment Mgmt, Prescriptions]
        F[Supabase Postgres<br/>Structured Data<br/>Users, Consultations]
    end

    subgraph "Media & Signaling"
        G[WebRTC Signaling Server<br/>Node.js + WebSocket<br/>Railway Free]
        H[WebRTC P2P<br/>Free STUN<br/>No TURN Initially]
    end

    subgraph "Storage & Notifications"
        I[Firebase Storage<br/>1GB Free<br/>Attachments]
        J[FCM + EmailJS<br/>Push & Email Notifications]
    end

    subgraph "Deployment & Monitoring"
        K[Vercel/Netlify<br/>Frontend Hosting]
        L[Firebase Analytics<br/>PostHog<br/>Usage Insights]
    end

    A --> C
    B --> C
    A --> D
    B --> D
    A --> E
    B --> E
    E --> F
    G --> H
    E --> I
    E --> J
    A --> K
    B --> K
    A --> L
    B --> L
```

### Component Descriptions
- **Client Side:** React for web dashboards, Expo React Native for mobile. Hosted on Vercel/Netlify free tiers.
- **Auth & Realtime:** Firebase Auth for secure login/roles, Firestore for realtime chat and scheduling.
- **API Backend:** Node.js Express on Railway free tier for business logic (appointments, prescriptions).
- **Database:** Supabase free Postgres for transactional data.
- **Media:** WebRTC P2P for 1:1 calls, simple WebSocket signaling server.
- **Storage:** Firebase Storage for docs/media.
- **Notifications:** FCM for push, EmailJS for emails.
- **Monitoring:** Firebase Analytics and PostHog for insights.

## Data Model & Database Schema

### Simplified Schema (Supabase Postgres)

```sql
-- Users table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    role TEXT CHECK (role IN ('patient', 'doctor', 'admin')),
    firebase_uid TEXT UNIQUE,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Appointments table
CREATE TABLE appointments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    doctor_id UUID REFERENCES users(id),
    patient_id UUID REFERENCES users(id),
    scheduled_time TIMESTAMP NOT NULL,
    status TEXT DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'completed', 'cancelled')),
    notes TEXT, -- Encrypted client-side
    created_at TIMESTAMP DEFAULT NOW()
);

-- Consultations table
CREATE TABLE consultations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    appointment_id UUID REFERENCES appointments(id),
    doctor_notes TEXT, -- Encrypted
    prescription_id UUID REFERENCES prescriptions(id),
    recording_url TEXT, -- Future: encrypted storage
    created_at TIMESTAMP DEFAULT NOW()
);

-- Prescriptions table
CREATE TABLE prescriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    doctor_id UUID REFERENCES users(id),
    patient_id UUID REFERENCES users(id),
    meds JSONB, -- Encrypted JSON
    valid_from DATE,
    valid_to DATE,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Audit Logs table
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    action TEXT NOT NULL, -- e.g., 'read', 'write'
    resource_type TEXT, -- e.g., 'appointment'
    resource_id UUID,
    timestamp TIMESTAMP DEFAULT NOW(),
    ip TEXT,
    reason TEXT
);
```

### Firestore Collections (Realtime)
- `/users/{userId}`: Profile data
- `/appointments/{appointmentId}`: Scheduling
- `/chats/{chatRoomId}/messages/{messageId}`: Realtime chat
- `/notifications/{userId}`: Push notifications

## Security & Compliance Measures

### MVP Security (Zero-Cost Focus)
- **Authentication:** Firebase Auth with email/password, Google sign-in. Custom claims for roles (patient, doctor, admin).
- **Encryption:** Sensitive fields (notes, meds) encrypted client-side using crypto-js before saving to DB/Storage.
- **RBAC:** Middleware in Node.js API checks Firebase JWT and role claims.
- **Transport Security:** HTTPS enforced by Vercel, Firebase, Railway.
- **Audit Logging:** All read/write operations logged in Postgres audit_logs table.
- **Privacy:** No PII stored unencrypted; client-side encryption for highly sensitive data.
- **Future Compliance:** HIPAA-like principles; audit logs for traceability.

### Limitations in MVP
- No end-to-end encryption for WebRTC (use SRTP built-in).
- Basic audit; no immutable logs yet.
- Free tiers limit data volume; monitor usage.

## WebRTC Implementation Plan

### MVP Video Call System
- **Type:** P2P 1:1 video calls only (no multi-party initially).
- **Signaling:** Node.js server with WebSocket (ws library) on Railway free tier. Handles offer/answer/ICE exchange.
- **STUN/TURN:** Free Google STUN server (stun.l.google.com:19302). No TURN initially; add metered.ca demo if needed for testing.
- **Client Integration:** React: use simple-peer or webrtc-adapter. Expo: expo-webrtc or react-native-webrtc.
- **Workflow:**
  1. User initiates call → Signaling server creates room.
  2. Exchange SDP offers/answers via WebSocket.
  3. ICE candidates exchanged.
  4. P2P connection established.
- **Future Upgrade:** Add SFU (e.g., Jitsi) after funding for multi-party/recording.

## Scalability & Performance Strategies

### MVP Scalability (Free Tiers)
- **Limits:** Firebase 10k MAU, Firestore 1GB/50k reads/day, Supabase free Postgres (500MB), Railway free container.
- **Strategies:**
  - Optimize queries; use Firestore for realtime, Postgres for transactions.
  - Client-side caching with local storage.
  - Monitor usage via Firebase Analytics.
- **Future Path:** Upgrade to paid tiers (e.g., Supabase Pro, Railway paid) when funding allows. Add read replicas, CDN.

### Performance Notes
- WebRTC: P2P minimizes latency; fallback to TURN if NAT issues.
- API: Stateless Node.js; autoscale via Railway if possible.
- Monitoring: Firebase Analytics for user metrics; PostHog for product insights.

## Phased MVP Roadmap

### Phase 0: Setup (1 Week)
- Set up Firebase project (Auth, Firestore, Storage).
- Create Supabase Postgres instance.
- Scaffold React + Expo apps.
- Deploy Node.js API and signaling server on Railway.
- Configure free STUN.

### Phase 1: Core Features (3 Weeks)
- Implement user registration/login with roles.
- Appointment booking and management.
- Realtime chat via Firestore.
- 1:1 WebRTC video calls.
- Basic health notes and prescription creation (PDF via pdfkit).

### Phase 2: UX & Presale (2 Weeks)
- Build presale landing page (Framer/Gumroad free).
- Add push notifications (FCM) and email reminders (EmailJS).
- Basic analytics dashboard.
- Implement audit logs and security checks.

### Phase 3: Testing & Launch (1-2 Weeks)
- Mobile optimization and testing.
- Deploy all services.
- Launch MVP with presale page for funding.

## Core Features & User Flows

### Key Features
- Secure registration/login (Firebase).
- Appointment scheduling (API + Firestore).
- Realtime chat (Firestore).
- 1:1 video calls (WebRTC).
- Health notes and prescriptions (encrypted storage).
- Notifications (FCM/EmailJS).

### User Flows (Mermaid Example)

```mermaid
sequenceDiagram
    participant P as Patient
    participant D as Doctor
    participant A as API
    participant F as Firestore
    participant S as Signaling

    P->>A: Register/Login
    A->>F: Store user data
    P->>A: Book appointment
    A->>F: Create appointment
    D->>F: Accept appointment
    P->>F: Start chat
    D->>F: Respond in realtime
    P->>S: Initiate video call
    S->>D: Signal offer
    D->>S: Answer
    P->>D: P2P WebRTC connection
    D->>A: Save notes/prescription
    A->>F: Store encrypted data
    A->>P: Send notification
```

## Presale Landing Page Plan

### Tools: Framer (free tier) or Gumroad for pre-orders.
### Content:
- Ebook "The Future of Telemedicine in Africa" (digital pre-sale).
- Early access to MedTrack MVP.
- Newsletter signup (Mailchimp free).
- Countdown to beta launch.
### Integration: Link to Firebase Auth for waitlist; Stripe test mode for payments.

## Tech Stack Summary

| Layer          | Tool                  | Free Tier/Limit          | Role                          |
|----------------|-----------------------|--------------------------|-------------------------------|
| Frontend Web  | React (Vercel)       | Free deploy             | Doctor/Admin dashboard       |
| Mobile        | React Native (Expo)  | Free                    | Patient/Doctor app           |
| Auth          | Firebase Auth        | 10k MAU                 | Login & roles                |
| Realtime DB   | Firestore            | 1GB/50k reads/day       | Chat & scheduling            |
| API Server    | Express (Railway)    | Free container          | Business logic               |
| Database      | Supabase Postgres    | 500MB                   | Structured data              |
| Storage       | Firebase Storage     | 1GB                     | Docs & media                 |
| Video         | WebRTC + WebSocket   | Free STUN               | 1:1 calls                    |
| Notifications | FCM + EmailJS        | Free                    | Push & email                 |
| Analytics     | Firebase/PostHog     | Free                    | Usage insights               |
| Landing       | Framer/Gumroad       | Free                    | Presale page                 |

## Review & Next Steps
This document outlines the zero-cost MVP architecture for MedTrack. It ensures scalability for future funding while launching at $0.

**Questions for Refinement:**
- Any specific features to prioritize or deprioritize?
- Preferred tools (e.g., Supabase vs. Neon for DB)?
- Additional security requirements?

Once approved, switch to Code mode to implement the scaffold and core features.