import { useState, useEffect, useRef } from 'react';
import { CATEGORIES, apiCall } from './useAdminApi';
import AnswersView from './AnswersView';

function TeamsTab({ showToast }) {
  const [teams, setTeams] = useState([]);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [search, setSearch] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const searchRef = useRef(null);
  const [editingTeam, setEditingTeam] = useState(null);
  const [teamForm, setTeamForm] = useState({ name: '', category: '', club_name: '', member1_name: '', member2_name: '', member3_name: '' });
  const [viewingAnswers, setViewingAnswers] = useState(null);

  useEffect(() => { fetchTeams(); }, [categoryFilter]);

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
        if (categoryFilter) params.append('category', categoryFilter);
        params.append('search', search);
        const data = await apiCall(`/api/admin/teams?${params}`);
        setSearchResults(data.slice(0, 10));
        setShowSearchDropdown(true);
      } catch { /* ignore */ }
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchTeams = async () => {
    try {
      const params = new URLSearchParams();
      if (categoryFilter) params.append('category', categoryFilter);
      if (search) params.append('search', search);
      const data = await apiCall(`/api/admin/teams?${params}`);
      setTeams(data);
    } catch (err) { showToast(err.message, 'error'); }
  };

  const deleteTeam = async (id) => {
    if (!confirm('Ești sigur? Această acțiune va șterge echipa și toate datele asociate.')) return;
    try {
      await apiCall(`/api/admin/teams/${id}`, { method: 'DELETE' });
      showToast('Echipa a fost ștearsă.');
      fetchTeams();
    } catch (err) { showToast(err.message, 'error'); }
  };

  const startEditTeam = (t) => {
    setEditingTeam(t.id);
    setTeamForm({
      name: t.name || '', category: t.category || '', club_name: t.club_name || '',
      member1_name: t.member1_name || '', member2_name: t.member2_name || '', member3_name: t.member3_name || ''
    });
  };

  const handleSaveTeam = async (teamId) => {
    try {
      await apiCall(`/api/admin/teams/${teamId}`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(teamForm)
      });
      showToast('Echipă actualizată.');
      setEditingTeam(null);
      fetchTeams();
    } catch (err) { showToast(err.message, 'error'); }
  };

  const resetScore = async (teamId) => {
    if (!confirm('⚠️ ATENȚIE: Resetarea scorului va șterge rezultatul echipei și va debloca tokenul. Continuați?')) return;
    try {
      await apiCall('/api/admin/emergency/reset-score', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ teamId }),
      });
      showToast('Scor resetat.');
      fetchTeams();
    } catch (err) { showToast(err.message, 'error'); }
  };

  const formatTime = (ms) => {
    if (!ms) return '--';
    const mins = Math.floor(ms / 60000);
    const secs = Math.floor((ms % 60000) / 1000);
    const millis = ms % 1000;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}:${String(millis).padStart(3, '0')}`;
  };

  // If viewing answers, show AnswersView
  if (viewingAnswers) {
    return <AnswersView teamId={viewingAnswers} showToast={showToast}
      onBack={() => setViewingAnswers(null)} />;
  }

  return (
    <div className="glass-card overflow-hidden animate-fade-in-up">
      <div className="p-4 border-b border-slate-700/50 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-white">Toate Echipele ({teams.length})</h2>
        <div className="flex gap-2 items-center flex-wrap">
          <div className="relative" ref={searchRef}>
            <input id="admin-team-search" value={search}
              onChange={(e) => setSearch(e.target.value)}
              onFocus={() => searchResults.length > 0 && setShowSearchDropdown(true)}
              className="input-field text-sm py-1 px-3" style={{ width: '220px' }}
              placeholder="🔍 Caută echipă..." autoComplete="off" />
            {showSearchDropdown && searchResults.length > 0 && (
              <div className="absolute z-50 w-full mt-1 bg-slate-800 border border-slate-600/50 rounded-lg shadow-xl max-h-48 overflow-y-auto">
                {searchResults.map(t => (
                  <button key={t.id}
                    className="w-full text-left px-3 py-2 text-sm text-white hover:bg-slate-700/50 transition-colors border-b border-slate-700/30 last:border-0"
                    onClick={() => { setSearch(t.name); setShowSearchDropdown(false); fetchTeams(); }}>
                    <span className="font-medium">{t.name}</span>
                    <span className="ml-2 text-xs px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-300">{t.category}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}
            className="select-field text-sm py-1 px-3 border-slate-600/50"
            style={{ width: 'auto', minWidth: '150px', backgroundPosition: 'right 0.5rem center' }}>
            <option value="">Toate categoriile</option>
            {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <button onClick={() => { setSearch(''); fetchTeams(); }} className="btn-outline text-sm py-1 px-3">🔄</button>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="data-table">
          <thead>
            <tr><th>ID</th><th>Echipă</th><th>Categorie</th><th>Token</th><th>Status</th><th>Scor</th><th>Timp</th><th>Acțiuni</th></tr>
          </thead>
          <tbody>
            {teams.map(t => (
              <tr key={t.id}>
                <td>{t.id}</td>
                {editingTeam === t.id ? (
                  <td colSpan="6">
                    <div className="bg-slate-800/50 p-3 rounded-lg border border-blue-500/30 w-full mb-1">
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-xs text-slate-400 mb-1 font-medium">Nume Echipă</label>
                          <input className="input-field text-xs py-1 px-2" value={teamForm.name} onChange={e => setTeamForm({...teamForm, name: e.target.value})} />
                        </div>
                        <div>
                          <label className="block text-xs text-slate-400 mb-1 font-medium">Categorie</label>
                          <select className="select-field text-xs py-1 px-2" value={teamForm.category} onChange={e => setTeamForm({...teamForm, category: e.target.value})}>
                            <option value="">Categorie</option>
                            {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs text-slate-400 mb-1 font-medium">Nume Club</label>
                          <input className="input-field text-xs py-1 px-2" value={teamForm.club_name} onChange={e => setTeamForm({...teamForm, club_name: e.target.value})} />
                        </div>
                        <div>
                          <label className="block text-xs text-slate-400 mb-1 font-medium">Membru 1</label>
                          <input className="input-field text-xs py-1 px-2" value={teamForm.member1_name} onChange={e => setTeamForm({...teamForm, member1_name: e.target.value})} />
                        </div>
                        <div>
                          <label className="block text-xs text-slate-400 mb-1 font-medium">Membru 2</label>
                          <input className="input-field text-xs py-1 px-2" value={teamForm.member2_name} onChange={e => setTeamForm({...teamForm, member2_name: e.target.value})} />
                        </div>
                        <div>
                          <label className="block text-xs text-slate-400 mb-1 font-medium">Membru 3</label>
                          <input className="input-field text-xs py-1 px-2" value={teamForm.member3_name} onChange={e => setTeamForm({...teamForm, member3_name: e.target.value})} />
                        </div>
                      </div>
                    </div>
                  </td>
                ) : (
                  <>
                    <td className="font-semibold text-white">{t.name}</td>
                    <td><span className="px-2 py-0.5 rounded-full text-xs bg-blue-500/20 text-blue-300">{t.category}</span></td>
                    <td><span className="font-mono text-amber-400">{t.token_string || '-'}</span></td>
                    <td>
                      {t.is_used ? (
                        <span className="px-2 py-0.5 rounded-full text-xs bg-red-500/20 text-red-300">🔒 Blocat</span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-xs bg-green-500/20 text-green-300">🔓 Liber</span>
                      )}
                    </td>
                    <td className="font-bold text-amber-400">{t.score ?? '-'}</td>
                    <td className="font-mono text-sm">{formatTime(t.time_taken_ms)}</td>
                  </>
                )}
                <td>
                  <div className="flex gap-1 flex-wrap">
                    {editingTeam === t.id ? (
                      <>
                        <button onClick={() => handleSaveTeam(t.id)} className="text-xs px-2 py-1 bg-green-600/20 text-green-300 rounded hover:bg-green-600/40">Salvează</button>
                        <button onClick={() => setEditingTeam(null)} className="text-xs px-2 py-1 bg-slate-600/20 text-slate-300 rounded hover:bg-slate-600/40">Anulează</button>
                      </>
                    ) : (
                      <>
                        {t.score !== null && t.score !== undefined && (
                          <>
                            <button onClick={() => setViewingAnswers(t.id)}
                              className="text-xs px-2 py-1 bg-emerald-600/20 text-emerald-300 rounded hover:bg-emerald-600/40 transition-colors">
                              Răspunsuri
                            </button>
                            <button onClick={() => resetScore(t.id)}
                              className="text-xs px-2 py-1 bg-amber-600/20 text-amber-300 rounded hover:bg-amber-600/40 transition-colors">
                              Reset
                            </button>
                          </>
                        )}
                        <button onClick={() => startEditTeam(t)}
                          className="text-xs px-2 py-1 bg-blue-600/20 text-blue-300 rounded hover:bg-blue-600/40 transition-colors">
                          Editează
                        </button>
                        <button onClick={() => deleteTeam(t.id)}
                          className="text-xs px-2 py-1 bg-red-600/20 text-red-300 rounded hover:bg-red-600/40 transition-colors">
                          Șterge
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default TeamsTab;
