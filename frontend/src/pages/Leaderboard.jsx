import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

function Leaderboard() {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');

  useEffect(() => {
    fetchLeaderboard();
    const interval = setInterval(fetchLeaderboard, 10000); // Auto-refresh every 10s
    return () => clearInterval(interval);
  }, []);

  const fetchLeaderboard = async () => {
    try {
      const res = await fetch('/api/leaderboard');
      const data = await res.json();
      setResults(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (ms) => {
    if (!ms) return '--:--:---';
    const minutes = Math.floor(ms / 60000);
    const seconds = Math.floor((ms % 60000) / 1000);
    const millis = ms % 1000;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}:${String(millis).padStart(3, '0')}`;
  };

  const filtered = filter
    ? results.filter(r => r.category.toLowerCase() === filter.toLowerCase())
    : results;

  const getMedal = (index) => {
    if (index === 0) return '🥇';
    if (index === 1) return '🥈';
    if (index === 2) return '🥉';
    return `#${index + 1}`;
  };

  return (
    <div className="page-container">
      <Link to="/" className="text-slate-400 hover:text-white mb-6 inline-flex items-center gap-2 no-underline transition-colors">
        ← Înapoi acasă
      </Link>

      <div className="text-center mb-8 animate-fade-in-up">
        <div className="text-5xl mb-3">🏆</div>
        <h1 className="page-title gradient-text">Clasament Live</h1>
        <p className="page-subtitle">Rezultatele competiției se actualizează automat</p>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap justify-center gap-2 mb-6">
        <button
          onClick={() => setFilter('')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
            !filter ? 'bg-blue-600 text-white' : 'bg-slate-700/50 text-slate-400 hover:bg-slate-600/50'
          }`}
        >
          Toate
        </button>
        {['Junior', 'Open', 'Family', 'Seniori', 'Veterani', 'Elite', 'Feminin'].map(cat => (
          <button
            key={cat}
            onClick={() => setFilter(cat)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              filter === cat ? 'bg-blue-600 text-white' : 'bg-slate-700/50 text-slate-400 hover:bg-slate-600/50'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Leaderboard Table */}
      <div className="glass-card overflow-hidden animate-fade-in-up">
        {loading ? (
          <div className="p-8 text-center text-slate-400">
            <div className="text-3xl animate-spin mb-2">⏳</div>
            Se încarcă...
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center text-slate-500">
            <div className="text-3xl mb-2">📭</div>
            Niciun rezultat încă.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Loc</th>
                  <th>Echipă</th>
                  <th>Categorie</th>
                  <th>Scor</th>
                  <th>Timp</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row, i) => (
                  <tr key={i} className={i < 3 ? 'bg-amber-500/5' : ''}>
                    <td>
                      <span className={`text-lg ${i < 3 ? 'text-2xl' : 'text-slate-500'}`}>
                        {getMedal(i)}
                      </span>
                    </td>
                    <td className="font-semibold text-white">{row.name}</td>
                    <td>
                      <span className="px-2 py-0.5 rounded-full text-xs bg-blue-500/20 text-blue-300">
                        {row.category}
                      </span>
                    </td>
                    <td>
                      <span className="font-bold text-amber-400 text-lg">{row.score}</span>
                    </td>
                    <td>
                      <span className="font-mono text-sm text-slate-300">{formatTime(row.time_taken_ms)}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="text-center mt-4 text-slate-600 text-xs">
        Se actualizează automat la fiecare 10 secunde
      </div>
    </div>
  );
}

export default Leaderboard;
