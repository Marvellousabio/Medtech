import React, { useState } from 'react';
import { useNotifications } from '../hooks/useNotifications';
import './NotificationBell.css';

const NotificationBell: React.FC = () => {
  const { notifications, clearNotifications } = useNotifications();
  const [showDropdown, setShowDropdown] = useState(false);

  const unreadCount = notifications.length;

  const handleBellClick = () => {
    setShowDropdown(!showDropdown);
    if (showDropdown) {
      clearNotifications();
    }
  };

  return (
    <div className="notification-bell">
      <button
        className="bell-button"
        onClick={handleBellClick}
        title="Notifications"
      >
        🔔
        {unreadCount > 0 && (
          <span className="notification-badge">{unreadCount}</span>
        )}
      </button>

      {showDropdown && (
        <div className="notification-dropdown">
          <div className="dropdown-header">
            <h4>Notifications</h4>
            {notifications.length > 0 && (
              <button
                className="clear-all-btn"
                onClick={clearNotifications}
              >
                Clear All
              </button>
            )}
          </div>

          <div className="notification-list">
            {notifications.length === 0 ? (
              <div className="no-notifications">
                No new notifications
              </div>
            ) : (
              notifications.map((notification, index) => (
                <div key={index} className="notification-item">
                  <div className="notification-title">
                    {notification.notification?.title || 'MedTrack'}
                  </div>
                  <div className="notification-body">
                    {notification.notification?.body || notification.data?.message}
                  </div>
                  <div className="notification-time">
                    {new Date().toLocaleTimeString()}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;