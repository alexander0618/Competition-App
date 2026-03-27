import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

const CATEGORIES = ['Junior', 'Open', 'Family', 'Seniori', 'Veterani', 'Elite', 'Feminin'];

function StaffDashboard() {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [tokenStatusFilter, setTokenStatusFilter] = useState('');
  const [teams, setTeams] = useState([]);
  const [selectedTeam, setSelectedTeam] = useState(null);
  const [loading, setLoading] = useState(false);
  const [resetReason, setResetReason] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [toast, setToast] = useState(null);
  // Token info for selected team
  const [tokenDetail, setTokenDetail] = useState(null);
  // My requests tracking for live notifications
  const myRequestsRef = useRef({});
  const navigate = useNavigate();

  const fingerprint = sessionStorage.getItem('staffFingerprint');
  const staffName = sessionStorage.getItem('staffName');

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 6000);
  };

  useEffect(() => {
    if (!fingerprint) {
      navigate('/staff-login');
    }
    // Request browser notification permission
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, [fingerprint, navigate]);

  // Poll for request status changes every 5s
  useEffect(() => {
    if (!fingerprint) return;
    const pollRequests = async () => {
      try {
        const res = await fetch(`/api/staff/my-requests?fingerprint=${fingerprint}`);
        const data = await res.json();
        if (!res.ok) return;

        for (const req of data) {
          const prevStatus = myRequestsRef.current[req.id];
          // If we had a previous status and it changed from pending
          if (prevStatus === 'pending' && req.status !== 'pending') {
            const isApproved = req.status === 'approved';
            const emoji = isApproved ? '✅' : '❌';
            const statusText = isApproved ? 'aprobată' : 'respinsă';
            const teamText = req.team_name ? ` (${req.team_name})` : '';
            const msg = `${emoji} Cererea pentru ${req.token_string}${teamText} a fost ${statusText}!`;

            showToast(msg, isApproved ? 'success' : 'error');

            // Browser notification
            if ('Notification' in window && Notification.permission === 'granted') {
              new Notification(`${emoji} Cerere ${statusText}`, {
                body: `Token ${req.token_string}${teamText} — cererea a fost ${statusText}.`,
                icon: '/favicon.ico',
                tag: `staff-request-${req.id}`,
              });
            }

            // Refresh token detail if viewing the affected team
            if (selectedTeam) {
              setSelectedTeam(prev => prev ? { ...prev } : null);
            }
          }
          myRequestsRef.current[req.id] = req.status;
        }
      } catch { /* silent */ }
    };
    pollRequests();
    const interval = setInterval(pollRequests, 5000);
    return () => clearInterval(interval);
  }, [fingerprint]);

  // Debounced team fetch
  useEffect(() => {
    if (!fingerprint) return;
    const timer = setTimeout(() => {
      fetchTeams();
    }, 300);
    return () => clearTimeout(timer);
  }, [search, categoryFilter, tokenStatusFilter, fingerprint]);

  const fetchTeams = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ fingerprint });
      if (search) params.append('search', search);
      if (categoryFilter) params.append('category', categoryFilter);

      // Fetch teams
      const res = await fetch(`/api/staff/teams?${params}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      // If token status filter is set, also fetch tokens and cross-filter
      if (tokenStatusFilter) {
        const tokenParams = new URLSearchParams({ fingerprint });
        if (tokenStatusFilter) tokenParams.append('status', tokenStatusFilter);
        const tokenRes = await fetch(`/api/staff/tokens?${tokenParams}`);
        const tokenData = await tokenRes.json();
        if (tokenRes.ok) {
          const tokenTeamIds = new Set(tokenData.map(tk => tk.team_id));
          setTeams(data.filter(t => tokenTeamIds.has(t.id)));
        } else {
          setTeams(data);
        }
      } else {
        setTeams(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // When a team is selected, fetch its token detail
  useEffect(() => {
    if (!selectedTeam || !fingerprint) {
      setTokenDetail(null);
      return;
    }
    const fetchTokenDetail = async () => {
      try {
        const params = new URLSearchParams({ fingerprint });
        const res = await fetch(`/api/staff/tokens?${params}`);
        const data = await res.json();
        if (res.ok) {
          const match = data.find(tk => tk.team_id === selectedTeam.id);
          setTokenDetail(match || null);
        }
      } catch { /* ignore */ }
    };
    fetchTokenDetail();
  }, [selectedTeam, fingerprint]);

  const requestReset = async (tokenId) => {
    setResetLoading(true);
    try {
      const res = await fetch('/api/staff/request-reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fingerprint, tokenId, reason: resetReason || undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      showToast(data.message);
      setResetReason('');
      // Refresh token detail
      setSelectedTeam({ ...selectedTeam });
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setResetLoading(false);
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem('staffFingerprint');
    sessionStorage.removeItem('staffName');
    navigate('/staff-login');
  };

  return (
    <div className="page-container">
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}

      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="page-title text-left text-2xl mb-0">Dashboard Staff</h1>
          <p className="text-slate-400 text-sm">Bine ai venit, {staffName}!</p>
        </div>
        <button onClick={handleLogout} className="btn-outline text-sm px-4 py-2">
          Deconectare
        </button>
      </div>

      {/* Search & Filters */}
      <div className="glass-card p-6 mb-6 animate-fade-in-up">
        <label className="label" htmlFor="team-search">Caută și Filtrează</label>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            id="team-search"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setSelectedTeam(null); }}
            className="input-field"
            style={{ flex: 1, minWidth: '0' }}
            placeholder="Începe să tastezi numele echipei..."
            autoComplete="off"
          />
          <select
            value={categoryFilter}
            onChange={(e) => { setCategoryFilter(e.target.value); setSelectedTeam(null); }}
            className="select-field"
            style={{ width: 'auto', minWidth: '10rem', flexShrink: 0 }}
          >
            <option value="">Toate categoriile</option>
            {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <select
            value={tokenStatusFilter}
            onChange={(e) => { setTokenStatusFilter(e.target.value); setSelectedTeam(null); }}
            className="select-field"
            style={{ width: 'auto', minWidth: '10rem', flexShrink: 0 }}
          >
            <option value="">Toți tokenii</option>
            <option value="used">🔒 Folosiți</option>
            <option value="active">🔓 Activi</option>
          </select>
        </div>

        {/* Team List */}
        {teams.length > 0 && (
          <div className="mt-3 space-y-2 max-h-64 overflow-y-auto">
            {teams.map((team) => (
              <button
                key={team.id}
                id={`team-result-${team.id}`}
                onClick={() => setSelectedTeam(selectedTeam?.id === team.id ? null : team)}
                className={`w-full text-left p-3 rounded-lg transition-all duration-200 ${
                  selectedTeam?.id === team.id
                    ? 'bg-blue-600/30 border border-blue-500/50'
                    : 'glass-card-lighter hover:bg-slate-600/30'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-semibold text-white">{team.name}</span>
                    <span className="ml-2 text-xs px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300">
                      {team.category}
                    </span>
                  </div>
                  <span className="text-slate-500 text-xs">#{team.id}</span>
                </div>
              </button>
            ))}
          </div>
        )}

        {search && teams.length === 0 && !loading && (
          <p className="text-slate-500 text-sm mt-3">Nicio echipă găsită.</p>
        )}
      </div>

      {/* Selected Team — Token Info + Details + Actions */}
      {selectedTeam && (
        <div className="glass-card p-6 animate-fade-in-up border border-blue-500/30">
          {/* Token Reveal */}
          <h2 className="text-lg font-bold text-white mb-4">
            Token pentru: <span className="text-blue-400">{selectedTeam.name}</span>
          </h2>
          <div className="text-center mb-6">
            <p className="text-slate-400 text-sm mb-2">Token Participant</p>
            <div className="bg-slate-900/60 border-2 border-amber-500/50 rounded-xl p-6 inline-block">
              <span className="font-mono text-4xl font-bold text-amber-400 tracking-[0.4em]">
                {selectedTeam.token_string || 'N/A'}
              </span>
            </div>
            <p className="text-slate-500 text-xs mt-3">
              Comunică acest token echipei {selectedTeam.name}
            </p>
          </div>

          {/* Token Detail Grid */}
          {tokenDetail && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
                <div className="glass-card-lighter p-3">
                  <p className="text-xs text-slate-400">Echipă</p>
                  <p className="text-white font-medium text-sm">{tokenDetail.team_name || '-'}</p>
                </div>
                <div className="glass-card-lighter p-3">
                  <p className="text-xs text-slate-400">Categorie</p>
                  <p className="text-white font-medium text-sm">{tokenDetail.team_category || '-'}</p>
                </div>
                <div className="glass-card-lighter p-3">
                  <p className="text-xs text-slate-400">Status</p>
                  <p className={`font-medium text-sm ${tokenDetail.is_used ? 'text-red-400' : 'text-green-400'}`}>
                    {tokenDetail.is_used ? '🔒 Folosit' : '🔓 Activ'}
                  </p>
                </div>
                <div className="glass-card-lighter p-3">
                  <p className="text-xs text-slate-400">Cerere resetare</p>
                  <p className={`font-medium text-sm ${parseInt(tokenDetail.pending_request) > 0 ? 'text-amber-400' : 'text-slate-400'}`}>
                    {parseInt(tokenDetail.pending_request) > 0 ? '🟡 În așteptare' : 'Nicio cerere'}
                  </p>
                </div>
              </div>

              {/* Request Reset */}
              {tokenDetail.is_used && parseInt(tokenDetail.pending_request) === 0 && (
                <div className="border-t border-slate-700/50 pt-4 mt-4">
                  <h4 className="text-sm font-semibold text-white mb-2">Solicită Resetare / Reactivare Token</h4>
                  <p className="text-slate-500 text-xs mb-3">
                    Cererea va fi trimisă administratorului pentru aprobare.
                  </p>
                  <div className="flex gap-2">
                    <input
                      value={resetReason}
                      onChange={(e) => setResetReason(e.target.value)}
                      className="input-field text-sm flex-1"
                      placeholder="Motiv (opțional)..."
                    />
                    <button
                      onClick={() => requestReset(tokenDetail.id)}
                      disabled={resetLoading}
                      className="btn-primary text-sm px-4"
                    >
                      {resetLoading ? '...' : '📨 Solicită Resetare'}
                    </button>
                  </div>
                </div>
              )}

              {parseInt(tokenDetail.pending_request) > 0 && (
                <div className="border-t border-slate-700/50 pt-4 mt-4">
                  <div className="bg-amber-900/20 border border-amber-500/30 rounded-lg p-3">
                    <p className="text-amber-300 text-sm font-medium">🟡 Cerere de resetare trimisă</p>
                    <p className="text-amber-400/70 text-xs mt-1">Așteptați aprobarea administratorului.</p>
                  </div>
                </div>
              )}

              {!tokenDetail.is_used && (
                <div className="border-t border-slate-700/50 pt-4 mt-4">
                  <div className="bg-emerald-900/20 border border-emerald-500/30 rounded-lg p-3">
                    <p className="text-emerald-300 text-sm font-medium">✅ Token activ</p>
                    <p className="text-emerald-400/70 text-xs mt-1">Acest token este disponibil și poate fi folosit.</p>
                  </div>
                </div>
              )}
            </>
          )}

          {!tokenDetail && (
            <div className="text-center text-slate-500 text-sm mt-2">
              Se încarcă detalii token...
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default StaffDashboard;
