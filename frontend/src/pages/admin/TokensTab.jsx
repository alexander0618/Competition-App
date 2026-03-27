import { useState, useEffect, useRef } from 'react';
import { CATEGORIES, apiCall } from './useAdminApi';

function TokensTab({ showToast }) {
  const [tokens, setTokens] = useState([]);
  const [staffCount, setStaffCount] = useState(1);
  const [roleFilter, setRoleFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const searchRef = useRef(null);
  const [editingStaffName, setEditingStaffName] = useState(null);
  const [staffNameForm, setStaffNameForm] = useState('');

  useEffect(() => { fetchTokens(); }, [roleFilter, categoryFilter, statusFilter]);

  useEffect(() => {
    const handler = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) setShowSearchDropdown(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Autocomplete
  useEffect(() => {
    if (!search || search.length < 1) { setSearchResults([]); setShowSearchDropdown(false); return; }
    const timer = setTimeout(async () => {
      try {
        const params = new URLSearchParams();
        if (roleFilter) params.append('role', roleFilter);
        if (roleFilter === 'staff') { if (statusFilter) params.append('status', statusFilter); }
        else { if (categoryFilter) params.append('category', categoryFilter); }
        params.append('search', search);
        const data = await apiCall(`/api/admin/tokens?${params}`);
        setSearchResults(data.slice(0, 10));
        setShowSearchDropdown(true);
      } catch { /* ignore */ }
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchTokens = async () => {
    try {
      const params = new URLSearchParams();
      if (roleFilter) params.append('role', roleFilter);
      if (roleFilter === 'staff') { if (statusFilter) params.append('status', statusFilter); }
      else { if (categoryFilter) params.append('category', categoryFilter); }
      if (search) params.append('search', search);
      const data = await apiCall(`/api/admin/tokens?${params}`);
      setTokens(data);
    } catch (err) { showToast(err.message, 'error'); }
  };

  const generateStaffTokens = async () => {
    try {
      const data = await apiCall('/api/admin/tokens/generate-staff', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ count: staffCount }),
      });
      showToast(data.message);
      fetchTokens();
    } catch (err) { showToast(err.message, 'error'); }
  };

  const deleteToken = async (id) => {
    if (!confirm('Ești sigur că vrei să ștergi acest token?')) return;
    try {
      await apiCall(`/api/admin/tokens/${id}`, { method: 'DELETE' });
      showToast('Token șters.');
      fetchTokens();
    } catch (err) { showToast(err.message, 'error'); }
  };

  const toggleStaffToken = async (id) => {
    try {
      await apiCall(`/api/admin/tokens/${id}/toggle`, { method: 'POST' });
      showToast('Status token modificat.');
      fetchTokens();
    } catch (err) { showToast(err.message, 'error'); }
  };

  const handleSaveStaffName = async (tokenId) => {
    try {
      await apiCall(`/api/admin/tokens/${tokenId}/staff-name`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ staff_name: staffNameForm }),
      });
      showToast('Nume staff actualizat.');
      setEditingStaffName(null);
      fetchTokens();
    } catch (err) { showToast(err.message, 'error'); }
  };

  const unlockDevice = async (tokenId) => {
    try {
      await apiCall('/api/admin/emergency/unlock-device', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tokenId }),
      });
      showToast('Dispozitiv deblocat.');
      fetchTokens();
    } catch (err) { showToast(err.message, 'error'); }
  };

  const regenerateToken = async (tokenId) => {
    try {
      const data = await apiCall('/api/admin/emergency/regenerate-token', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tokenId }),
      });
      showToast(`Token regenerat: ${data.newToken}`);
      fetchTokens();
    } catch (err) { showToast(err.message, 'error'); }
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="glass-card p-6">
        <h2 className="text-lg font-bold text-white mb-4">Generează Tokeni Staff</h2>
        <div className="flex items-center gap-4">
          <input type="number" min="1" max="100" value={staffCount}
            onChange={(e) => setStaffCount(parseInt(e.target.value) || 1)}
            className="input-field w-24" />
          <button onClick={generateStaffTokens} className="btn-primary" id="gen-staff-tokens">
            Generează
          </button>
        </div>
      </div>

      <div className="glass-card overflow-hidden">
        <div className="p-4 border-b border-slate-700/50 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-white">Toți Tokenii ({tokens.length})</h2>
          <div className="flex gap-2 items-center flex-wrap">
            <div className="relative" ref={searchRef}>
              <input id="admin-token-search" value={search}
                onChange={(e) => setSearch(e.target.value)}
                onFocus={() => searchResults.length > 0 && setShowSearchDropdown(true)}
                className="input-field text-sm py-1 px-3" style={{ width: '200px' }}
                placeholder="🔍 Caută token..." autoComplete="off" />
              {showSearchDropdown && searchResults.length > 0 && (
                <div className="absolute z-50 w-full mt-1 bg-slate-800 border border-slate-600/50 rounded-lg shadow-xl max-h-48 overflow-y-auto">
                  {searchResults.map(tk => (
                    <button key={tk.id}
                      className="w-full text-left px-3 py-2 text-sm text-white hover:bg-slate-700/50 transition-colors border-b border-slate-700/30 last:border-0"
                      onClick={() => { setSearch(tk.token_string); setShowSearchDropdown(false); fetchTokens(); }}>
                      <span className="font-mono text-amber-400">{tk.token_string}</span>
                      <span className="ml-2 text-xs text-slate-400">{tk.team_name || tk.staff_name || '-'}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <select value={roleFilter} onChange={(e) => { setRoleFilter(e.target.value); setStatusFilter(''); setCategoryFilter(''); }}
              className="select-field text-sm py-1 px-3 border-slate-600/50"
              style={{ width: 'auto', minWidth: '130px', backgroundPosition: 'right 0.5rem center' }}>
              <option value="">Toate rolurile</option>
              <option value="participant">Participanți</option>
              <option value="staff">Staff</option>
            </select>
            {roleFilter === 'staff' ? (
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
                className="select-field text-sm py-1 px-3 border-slate-600/50"
                style={{ width: 'auto', minWidth: '140px', backgroundPosition: 'right 0.5rem center' }}>
                <option value="">Toate statusurile</option>
                <option value="active">🟢 Activi</option>
                <option value="disabled">🔴 Dezactivați</option>
              </select>
            ) : (
              <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}
                className="select-field text-sm py-1 px-3 border-slate-600/50"
                style={{ width: 'auto', minWidth: '150px', backgroundPosition: 'right 0.5rem center' }}>
                <option value="">Toate categoriile</option>
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            )}
            <button onClick={() => { setSearch(''); fetchTokens(); }} className="btn-outline text-sm py-1 px-3">🔄</button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr><th>ID</th><th>Token</th><th>Rol</th><th>Echipă</th><th>Status</th><th>Staff</th><th>Acțiuni</th></tr>
            </thead>
            <tbody>
              {tokens.map(tk => (
                <tr key={tk.id}>
                  <td>{tk.id}</td>
                  <td className="font-mono text-amber-400 font-bold">{tk.token_string}</td>
                  <td>
                    <span className={`px-2 py-0.5 rounded-full text-xs ${
                      tk.role === 'staff' ? 'bg-purple-500/20 text-purple-300' : 'bg-blue-500/20 text-blue-300'
                    }`}>{tk.role}</span>
                  </td>
                  <td>{tk.team_name || (tk.team_id ? `#${tk.team_id}` : '-')}</td>
                  <td>
                    {tk.is_used ? (
                      <span className="text-red-400 text-xs">🔒 Folosit</span>
                    ) : (
                      <span className="text-green-400 text-xs">🔓 Disponibil</span>
                    )}
                  </td>
                  <td className="text-sm">
                    {editingStaffName === tk.id ? (
                      <div className="flex gap-1 items-center">
                        <input className="input-field text-xs py-0.5 px-2" style={{ width: '120px' }}
                          value={staffNameForm} onChange={(e) => setStaffNameForm(e.target.value)} placeholder="Nume staff" />
                        <button onClick={() => handleSaveStaffName(tk.id)} className="text-xs px-1.5 py-0.5 bg-green-600/20 text-green-300 rounded hover:bg-green-600/40">✓</button>
                        <button onClick={() => setEditingStaffName(null)} className="text-xs px-1.5 py-0.5 bg-slate-600/20 text-slate-300 rounded hover:bg-slate-600/40">✕</button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1">
                        <span>{tk.staff_name || '-'}</span>
                        {tk.role === 'staff' && (
                          <button onClick={() => { setEditingStaffName(tk.id); setStaffNameForm(tk.staff_name || ''); }}
                            className="text-xs px-1 py-0.5 text-blue-400 hover:text-blue-300" title="Editează nume staff">✏️</button>
                        )}
                      </div>
                    )}
                  </td>
                  <td>
                    <div className="flex gap-1 flex-wrap">
                      {tk.role === 'staff' ? (
                        <button onClick={() => toggleStaffToken(tk.id)}
                          className="text-xs px-2 py-1 bg-purple-600/20 text-purple-300 rounded hover:bg-purple-600/40 transition-colors">
                          {tk.is_used ? 'Dezactivează' : 'Activează'}
                        </button>
                      ) : (
                        <button onClick={() => unlockDevice(tk.id)}
                          className="text-xs px-2 py-1 bg-blue-600/20 text-blue-300 rounded hover:bg-blue-600/40 transition-colors">
                          Deblochează
                        </button>
                      )}
                      <button onClick={() => regenerateToken(tk.id)}
                        className="text-xs px-2 py-1 bg-amber-600/20 text-amber-300 rounded hover:bg-amber-600/40 transition-colors">
                        Regenerează
                      </button>
                      {tk.role === 'staff' && (
                        <button onClick={() => deleteToken(tk.id)}
                          className="text-xs px-2 py-1 bg-red-600/20 text-red-300 rounded hover:bg-red-600/40 transition-colors">
                          Șterge
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default TokensTab;
