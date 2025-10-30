import { useEffect, useState } from 'react';
import { messaging, requestNotificationPermission, onMessageListener } from '../firebase';
import { useAuth } from '../contexts/AuthContext';

export const useNotifications = () => {
  const { user } = useAuth();
  const [notificationToken, setNotificationToken] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;

    // Request notification permission and get token
    const setupNotifications = async () => {
      const token = await requestNotificationPermission();
      if (token) {
        setNotificationToken(token);
        // Send token to backend for storage
        console.log('Notification token:', token);
      }
    };

    setupNotifications();

    // Listen for foreground messages
    onMessageListener().then((payload: any) => {
      console.log('Received foreground message:', payload);
      setNotifications(prev => [...prev, payload]);

      // Show browser notification
      if (Notification.permission === 'granted') {
        new Notification(payload.notification.title, {
          body: payload.notification.body,
          icon: '/favicon.ico'
        });
      }
    }).catch(err => console.error('Failed to receive message:', err));

  }, [user]);

  const clearNotifications = () => {
    setNotifications([]);
  };

  return {
    notificationToken,
    notifications,
    clearNotifications
  };
};