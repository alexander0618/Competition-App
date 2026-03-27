import { useState, useEffect } from 'react';
import { apiCall } from './useAdminApi';

function RequestsTab({ showToast, onRequestsChange }) {
  const [requests, setRequests] = useState([]);
  const [statusFilter, setStatusFilter] = useState('pending');

  useEffect(() => { fetchRequests(); }, [statusFilter]);

  // Auto-poll every 5s while tab is open
  useEffect(() => {
    const interval = setInterval(() => {
      fetchRequests();
      if (onRequestsChange) onRequestsChange();
    }, 5000);
    return () => clearInterval(interval);
  }, [statusFilter]);

  const fetchRequests = async () => {
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.append('status', statusFilter);
      const data = await apiCall(`/api/admin/requests?${params}`);
      setRequests(data);
    } catch (err) { showToast(err.message, 'error'); }
  };

  const resolveRequest = async (id, action) => {
    try {
      const data = await apiCall(`/api/admin/requests/${id}/resolve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      showToast(data.message);
      fetchRequests();
      if (onRequestsChange) onRequestsChange();
    } catch (err) { showToast(err.message, 'error'); }
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="glass-card overflow-hidden">
        <div className="p-4 border-b border-slate-700/50 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-white">Cereri Resetare Token ({requests.length})</h2>
          <div className="flex gap-2">
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
              className="select-field text-sm py-1 px-3" style={{ width: 'auto', minWidth: '150px' }}>
              <option value="pending">🟡 În așteptare</option>
              <option value="approved">🟢 Aprobate</option>
              <option value="rejected">🔴 Respinse</option>
              <option value="">Toate</option>
            </select>
            <button onClick={fetchRequests} className="btn-outline text-sm py-1 px-3">🔄</button>
          </div>
        </div>
        <div className="divide-y divide-slate-700/30">
          {requests.map(r => (
            <div key={r.id} className="p-4 hover:bg-slate-700/20 transition-colors">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className="font-mono text-amber-400 font-bold">{r.token_string}</span>
                    <span className={`px-2 py-0.5 rounded-full text-xs ${
                      r.token_role === 'staff' ? 'bg-purple-500/20 text-purple-300' : 'bg-blue-500/20 text-blue-300'
                    }`}>{r.token_role}</span>
                    {r.team_name && <span className="text-sm text-slate-400">— {r.team_name}</span>}
                    <span className={`px-2 py-0.5 rounded-full text-xs ${
                      r.status === 'pending' ? 'bg-amber-500/20 text-amber-300' :
                      r.status === 'approved' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-red-500/20 text-red-300'
                    }`}>{r.status === 'pending' ? '🟡 În așteptare' : r.status === 'approved' ? '🟢 Aprobată' : '🔴 Respinsă'}</span>
                  </div>
                  <p className="text-slate-400 text-sm">Solicitat de: <span className="text-white">{r.requested_by || '-'}</span></p>
                  {r.reason && <p className="text-slate-500 text-xs mt-1">Motiv: {r.reason}</p>}
                  <p className="text-slate-600 text-xs mt-1">{new Date(r.created_at).toLocaleString('ro-RO')}</p>
                </div>
                {r.status === 'pending' && (
                  <div className="flex gap-1 flex-shrink-0">
                    <button onClick={() => resolveRequest(r.id, 'approve')}
                      className="text-xs px-3 py-1.5 bg-emerald-600/20 text-emerald-300 rounded hover:bg-emerald-600/40 transition-colors">
                      ✅ Aprobă
                    </button>
                    <button onClick={() => resolveRequest(r.id, 'reject')}
                      className="text-xs px-3 py-1.5 bg-red-600/20 text-red-300 rounded hover:bg-red-600/40 transition-colors">
                      ❌ Respinge
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
          {requests.length === 0 && (
            <div className="p-8 text-center text-slate-500">Nicio cerere{statusFilter ? ` cu statusul "${statusFilter}"` : ''}.</div>
          )}
        </div>
      </div>
    </div>
  );
}

export default RequestsTab;
