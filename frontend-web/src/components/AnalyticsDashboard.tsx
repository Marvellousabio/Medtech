import React, { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import './AnalyticsDashboard.css';

interface AnalyticsData {
  totalUsers: number;
  totalAppointments: number;
  completedAppointments: number;
  totalVideoCalls: number;
  averageCallDuration: number;
  userGrowth: Array<{ date: string; count: number }>;
  appointmentTrends: Array<{ date: string; count: number }>;
}

const AnalyticsDashboard: React.FC = () => {
  const { userProfile } = useAuth();
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (userProfile?.role !== 'admin') return;

    const fetchAnalytics = async () => {
      try {
        // In a real implementation, you'd have analytics endpoints
        // For MVP, we'll simulate with sample data
        const sampleData: AnalyticsData = {
          totalUsers: 1250,
          totalAppointments: 340,
          completedAppointments: 280,
          totalVideoCalls: 280,
          averageCallDuration: 24, // minutes
          userGrowth: [
            { date: '2024-01', count: 150 },
            { date: '2024-02', count: 280 },
            { date: '2024-03', count: 420 },
            { date: '2024-04', count: 650 },
            { date: '2024-05', count: 890 },
            { date: '2024-06', count: 1250 }
          ],
          appointmentTrends: [
            { date: '2024-01', count: 45 },
            { date: '2024-02', count: 52 },
            { date: '2024-03', count: 68 },
            { date: '2024-04', count: 89 },
            { date: '2024-05', count: 124 },
            { date: '2024-06', count: 145 }
          ]
        };

        setAnalytics(sampleData);
      } catch (error) {
        console.error('Error fetching analytics:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, [userProfile]);

  if (userProfile?.role !== 'admin') {
    return (
      <div className="access-denied">
        <h2>Access Denied</h2>
        <p>You need admin privileges to view analytics.</p>
      </div>
    );
  }

  if (loading) {
    return <div className="loading">Loading analytics...</div>;
  }

  if (!analytics) {
    return <div className="error">Failed to load analytics data</div>;
  }

  const completionRate = (analytics.completedAppointments / analytics.totalAppointments * 100).toFixed(1);

  return (
    <div className="analytics-dashboard">
      <h1>MedTrack Analytics Dashboard</h1>

      <div className="metrics-grid">
        <div className="metric-card">
          <div className="metric-icon">👥</div>
          <div className="metric-value">{analytics.totalUsers.toLocaleString()}</div>
          <div className="metric-label">Total Users</div>
        </div>

        <div className="metric-card">
          <div className="metric-icon">📅</div>
          <div className="metric-value">{analytics.totalAppointments}</div>
          <div className="metric-label">Total Appointments</div>
        </div>

        <div className="metric-card">
          <div className="metric-icon">✅</div>
          <div className="metric-value">{completionRate}%</div>
          <div className="metric-label">Completion Rate</div>
        </div>

        <div className="metric-card">
          <div className="metric-icon">📹</div>
          <div className="metric-value">{analytics.totalVideoCalls}</div>
          <div className="metric-label">Video Calls</div>
        </div>

        <div className="metric-card">
          <div className="metric-icon">⏱️</div>
          <div className="metric-value">{analytics.averageCallDuration}m</div>
          <div className="metric-label">Avg Call Duration</div>
        </div>
      </div>

      <div className="charts-section">
        <div className="chart-container">
          <h3>User Growth</h3>
          <div className="simple-chart">
            {analytics.userGrowth.map((point, index) => (
              <div key={index} className="chart-bar">
                <div
                  className="bar-fill"
                  style={{
                    height: `${(point.count / Math.max(...analytics.userGrowth.map(p => p.count))) * 100}%`
                  }}
                >
                  <span className="bar-value">{point.count}</span>
                </div>
                <span className="bar-label">{point.date}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="chart-container">
          <h3>Appointment Trends</h3>
          <div className="simple-chart">
            {analytics.appointmentTrends.map((point, index) => (
              <div key={index} className="chart-bar">
                <div
                  className="bar-fill"
                  style={{
                    height: `${(point.count / Math.max(...analytics.appointmentTrends.map(p => p.count))) * 100}%`
                  }}
                >
                  <span className="bar-value">{point.count}</span>
                </div>
                <span className="bar-label">{point.date}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="insights-section">
        <h3>Key Insights</h3>
        <div className="insights-grid">
          <div className="insight-card">
            <h4>Growth Rate</h4>
            <p>User base has grown by 733% in the last 6 months</p>
          </div>
          <div className="insight-card">
            <h4>Appointment Success</h4>
            <p>{completionRate}% of appointments are completed successfully</p>
          </div>
          <div className="insight-card">
            <h4>Platform Usage</h4>
            <p>Average consultation lasts {analytics.averageCallDuration} minutes</p>
          </div>
          <div className="insight-card">
            <h4>Engagement</h4>
            <p>82% of video calls happen within scheduled time</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AnalyticsDashboard;