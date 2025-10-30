import React, { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { collection, query, where, onSnapshot, orderBy, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import axios from 'axios';
import AppointmentBooking from './AppointmentBooking';
import VideoCall from './VideoCall';
import NotificationBell from './NotificationBell';
import './Dashboard.css';

interface Appointment {
  id: string;
  doctor_id: string;
  patient_id: string;
  scheduled_time: string;
  status: string;
  notes?: string;
  doctor_name?: string;
  patient_name?: string;
}

interface ChatMessage {
  id: string;
  text: string;
  senderId: string;
  senderName: string;
  timestamp: Date;
}

const Dashboard: React.FC = () => {
  const { user, userProfile, logout } = useAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [activeChat, setActiveChat] = useState<string | null>(null);
  const [showBooking, setShowBooking] = useState(false);
  const [videoCall, setVideoCall] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || !userProfile) return;

    // Load appointments
    const loadAppointments = async () => {
      try {
        const response = await axios.get(`${import.meta.env.VITE_API_BASE_URL}/appointments`, {
          headers: { Authorization: `Bearer ${await user.getIdToken()}` }
        });
        setAppointments(response.data);
      } catch (error) {
        console.error('Error loading appointments:', error);
      }
    };

    loadAppointments();
    setLoading(false);
  }, [user, userProfile]);

  useEffect(() => {
    if (!activeChat) return;

    // Subscribe to chat messages
    const q = query(
      collection(db, 'chats', activeChat, 'messages'),
      orderBy('timestamp', 'asc')
    );

    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const messages: ChatMessage[] = [];
      querySnapshot.forEach((doc) => {
        messages.push({
          id: doc.id,
          ...doc.data(),
          timestamp: doc.data().timestamp?.toDate() || new Date()
        } as ChatMessage);
      });
      setChatMessages(messages);
    });

    return unsubscribe;
  }, [activeChat]);

  const sendMessage = async () => {
    if (!newMessage.trim() || !activeChat || !user || !userProfile) return;

    try {
      await addDoc(collection(db, 'chats', activeChat, 'messages'), {
        text: newMessage,
        senderId: user.uid,
        senderName: userProfile.name,
        timestamp: serverTimestamp()
      });
      setNewMessage('');
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      sendMessage();
    }
  };

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <h1>MedTrack Dashboard</h1>
        <div className="user-info">
          <NotificationBell />
          {userProfile?.role === 'admin' && (
            <button
              className="analytics-btn"
              onClick={() => window.location.href = '/analytics'}
            >
              Analytics
            </button>
          )}
          <span>Welcome, {userProfile?.name}</span>
          <span className="user-role">{userProfile?.role}</span>
          <button onClick={logout} className="logout-btn">Logout</button>
        </div>
      </header>

      <div className="dashboard-content">
        <div className="appointments-section">
          <div className="section-header">
            <h2>My Appointments</h2>
            {userProfile?.role === 'patient' && (
              <button className="book-appointment-btn" onClick={() => setShowBooking(true)}>
                Book Appointment
              </button>
            )}
          </div>
          <div className="appointments-list">
            {appointments.length === 0 ? (
              <p>No appointments scheduled</p>
            ) : (
              appointments.map((appointment) => (
                <div key={appointment.id} className="appointment-card">
                  <div className="appointment-info">
                    <h3>
                      {userProfile?.role === 'doctor' ? appointment.patient_name : appointment.doctor_name}
                    </h3>
                    <p>{new Date(appointment.scheduled_time).toLocaleString()}</p>
                    <span className={`status ${appointment.status}`}>
                      {appointment.status}
                    </span>
                  </div>
                  <div className="appointment-actions">
                    <button
                      className="chat-btn"
                      onClick={() => setActiveChat(appointment.id)}
                    >
                      Chat
                    </button>
                    {appointment.status === 'scheduled' && (
                      <button
                        className="start-call-btn"
                        onClick={() => setVideoCall(appointment.id)}
                      >
                        Start Call
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {activeChat && (
          <div className="chat-section">
            <div className="chat-header">
              <h3>Chat</h3>
              <button onClick={() => setActiveChat(null)}>Close</button>
            </div>
            <div className="chat-messages">
              {chatMessages.map((message) => (
                <div
                  key={message.id}
                  className={`message ${message.senderId === user?.uid ? 'own' : 'other'}`}
                >
                  <div className="message-sender">{message.senderName}</div>
                  <div className="message-text">{message.text}</div>
                  <div className="message-time">
                    {message.timestamp.toLocaleTimeString()}
                  </div>
                </div>
              ))}
            </div>
            <div className="chat-input">
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Type a message..."
              />
              <button onClick={sendMessage}>Send</button>
            </div>
          </div>
        )}

        {showBooking && (
          <AppointmentBooking onClose={() => setShowBooking(false)} />
        )}

        {videoCall && (
          <VideoCall
            appointmentId={videoCall}
            onClose={() => setVideoCall(null)}
          />
        )}
      </div>
    </div>
  );
};

export default Dashboard;