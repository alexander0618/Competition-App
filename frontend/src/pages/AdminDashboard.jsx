import { useState, useEffect, useRef } from 'react';
import { apiCall } from './admin/useAdminApi';
import TeamsTab from './admin/TeamsTab';
import TokensTab from './admin/TokensTab';
import QuestionsTab from './admin/QuestionsTab';
import RequestsTab from './admin/RequestsTab';
import SettingsTab from './admin/SettingsTab';
import EmergencyTab from './admin/EmergencyTab';

function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('teams');
  const [toast, setToast] = useState(null);
  const [notificationCount, setNotificationCount] = useState(0);
  const prevCountRef = useRef(0);

  // Security check: restrict Admin Panel to localhost
  useEffect(() => {
    const hostname = window.location.hostname;
    if (hostname !== 'localhost' && hostname !== '127.0.0.1') {
      window.location.href = '/';
    }
    // Request browser notification permission
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  // Poll notifications every 5s
  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 5000);
    return () => clearInterval(interval);
  }, []);

  const fetchNotifications = async () => {
    try {
      const data = await apiCall('/api/admin/notifications');
      const newCount = data.pending_count || 0;
      setNotificationCount(prev => {
        // If count increased, fire browser notification
        if (newCount > prevCountRef.current && prevCountRef.current >= 0) {
          const diff = newCount - prevCountRef.current;
          if ('Notification' in window && Notification.permission === 'granted') {
            new Notification('📨 Ștafeta Munților — Cerere Nouă', {
              body: `${diff} cerere${diff > 1 ? 'i' : ''} nouă de resetare token!`,
              icon: '/favicon.ico',
              tag: 'admin-request',
            });
          }
        }
        prevCountRef.current = newCount;
        return newCount;
      });
    } catch { /* silent */ }
  };

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const tabs = [
    { key: 'teams', label: '📋 Echipe' },
    { key: 'tokens', label: '🔑 Tokeni' },
    { key: 'questions', label: '❓ Întrebări' },
    { key: 'requests', label: `📨 Cereri${notificationCount > 0 ? ` (${notificationCount})` : ''}` },
    { key: 'settings', label: '⚙️ Programare' },
    { key: 'emergency', label: '🚨 Urgență' },
  ];

  return (
    <div className="page-container">
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}

      <div className="text-center mb-8 animate-fade-in-up">
        <h1 className="text-4xl font-black text-white mb-2">Panou Administrare</h1>
        <p className="text-slate-400">Gestionarea completă a competiției</p>
      </div>

      {/* Tab Navigation */}
      <div className="flex flex-wrap gap-2 mb-6 justify-center animate-fade-in-up">
        {tabs.map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === tab.key
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/25'
                : 'bg-slate-800/50 text-slate-400 hover:bg-slate-700/50 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'teams' && <TeamsTab showToast={showToast} />}
      {activeTab === 'tokens' && <TokensTab showToast={showToast} />}
      {activeTab === 'questions' && <QuestionsTab showToast={showToast} />}
      {activeTab === 'requests' && <RequestsTab showToast={showToast} onRequestsChange={fetchNotifications} />}
      {activeTab === 'settings' && <SettingsTab showToast={showToast} />}
      {activeTab === 'emergency' && <EmergencyTab showToast={showToast} />}
    </div>
  );
}

export default AdminDashboard;
