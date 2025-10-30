# MedTrack MVP - Telemedicine & Health Management System

A zero-cost telemedicine platform enabling secure doctor-patient video calls, built with React, React Native, and Firebase.

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- npm or yarn
- Firebase account
- Supabase account

### 1. Clone and Setup

```bash
# Install dependencies for all services
cd frontend-web && npm install
cd ../mobile && npm install
cd ../backend-api && npm install
cd ../signaling-server && npm install
```

### 2. Firebase Setup
1. Create a Firebase project at https://console.firebase.google.com/
2. Enable Authentication with Email/Password and Google providers
3. Enable Firestore Database
4. Enable Storage
5. Copy your config to `.env` files

### 3. Supabase Setup
1. Create a Supabase project at https://supabase.com/
2. Run the schema from `supabase-schema.sql` in the SQL editor
3. Copy your database URL to `backend-api/.env`

### 4. Environment Variables

Copy `.env.example` files to `.env` and fill in your credentials:

**backend-api/.env:**
```
DATABASE_URL=postgresql://...
JWT_SECRET=your-secret-key
```

**frontend-web/.env:**
```
REACT_APP_FIREBASE_API_KEY=...
REACT_APP_API_BASE_URL=http://localhost:3001/api
REACT_APP_SIGNALING_SERVER_URL=ws://localhost:8080
```

**mobile/.env:**
```
EXPO_PUBLIC_FIREBASE_API_KEY=...
EXPO_PUBLIC_API_BASE_URL=http://localhost:3001/api
EXPO_PUBLIC_SIGNALING_SERVER_URL=ws://localhost:8080
```

### 5. Run Development Servers

```bash
# Terminal 1: Backend API
cd backend-api && npm run dev

# Terminal 2: Signaling Server
cd signaling-server && npm run dev

# Terminal 3: React Web App
cd frontend-web && npm start

# Terminal 4: React Native App
cd mobile && npx expo start
```

## 📱 Features

### MVP Core Features
- ✅ User registration/login (Firebase Auth)
- ✅ Appointment scheduling
- ✅ Realtime chat (Firestore)
- ✅ 1:1 video calls (WebRTC P2P)
- ✅ Health notes and prescriptions
- ✅ Push notifications (FCM)
- ✅ Role-based access (patient/doctor/admin)

### Architecture
- **Frontend Web**: React + TypeScript (Doctor/Admin dashboard)
- **Mobile App**: React Native + Expo (Patient/Doctor app)
- **Backend API**: Node.js + Express + TypeScript
- **Database**: Supabase PostgreSQL
- **Realtime**: Firebase Firestore
- **Auth**: Firebase Authentication
- **Video**: WebRTC with custom signaling server
- **Storage**: Firebase Storage

## 🏗️ Project Structure

```
medtrack/
├── frontend-web/          # React web dashboard
├── mobile/               # React Native Expo app
├── backend-api/          # Node.js API server
├── signaling-server/     # WebRTC signaling server
├── supabase-schema.sql   # Database schema
└── MVP_Architecture.md   # Technical documentation
```

## 🚀 Deployment (Zero Cost)

### Free Tier Deployments
- **Frontend Web**: Vercel (vercel.com)
- **Mobile App**: Expo Application Services
- **Backend API**: Railway (railway.app)
- **Signaling Server**: Railway or Render
- **Database**: Supabase free tier
- **Auth/Realtime**: Firebase free tier

### Deployment Commands

```bash
# Deploy web app to Vercel
cd frontend-web && vercel --prod

# Deploy backend to Railway
cd backend-api && railway deploy

# Deploy signaling server
cd signaling-server && railway deploy

# Build mobile app
cd mobile && eas build --platform all
```

## 🔧 Development

### Available Scripts

```bash
# Backend API
npm run dev          # Start development server
npm run build        # Build for production
npm start           # Start production server

# Frontend Web
npm start           # Start development server
npm run build       # Build for production
npm test            # Run tests

# Mobile
npx expo start      # Start Expo development server
npx expo run:ios    # Run on iOS simulator
npx expo run:android # Run on Android emulator

# Signaling Server
npm run dev         # Start development server
npm run build       # Build for production
npm start           # Start production server
```

## 📊 Monitoring & Analytics

- **Firebase Analytics**: User behavior and app performance
- **PostHog**: Product analytics (free tier available)
- **Supabase Dashboard**: Database monitoring
- **Railway/Render Logs**: Server monitoring

## 🔒 Security

- Firebase Authentication with JWT tokens
- Role-based access control (RBAC)
- Client-side encryption for sensitive data
- HTTPS everywhere
- Audit logging for compliance

## 📈 Roadmap

### Phase 1 (Current): MVP Launch
- Core telemedicine features
- Basic UI/UX
- Free tier deployment

### Phase 2: Enhanced Features
- Multi-party video calls (SFU)
- EHR integration
- Advanced analytics
- Billing system

### Phase 3: Enterprise Scale
- Multi-region deployment
- Advanced security
- API integrations
- Mobile app store launch

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 📞 Support

For questions or support, please open an issue on GitHub.

---

**Built with ❤️ for accessible healthcare in Africa and beyond.**