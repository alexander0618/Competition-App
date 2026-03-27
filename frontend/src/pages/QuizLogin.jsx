import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';

const CATEGORIES = ['Junior', 'Open', 'Family', 'Seniori', 'Veterani', 'Elite', 'Feminin'];

function QuizLogin() {
  const [teamName, setTeamName] = useState('');
  const [category, setCategory] = useState('');
  const [token, setToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const suggestionsRef = useRef(null);
  const navigate = useNavigate();

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e) => {
      if (suggestionsRef.current && !suggestionsRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Autocomplete team search
  useEffect(() => {
    if (!teamName || teamName.length < 1) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/teams/search?q=${encodeURIComponent(teamName)}`);
        const data = await res.json();
        if (res.ok) {
          setSuggestions(data);
          setShowSuggestions(data.length > 0);
        }
      } catch { /* ignore */ }
    }, 300);
    return () => clearTimeout(timer);
  }, [teamName]);

  const handleSelectSuggestion = (team) => {
    setTeamName(team.name);
    setCategory(team.category);
    setShowSuggestions(false);
    setSuggestions([]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/quiz-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ team_name: teamName, category, token }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      sessionStorage.setItem('quizFingerprint', data.fingerprint);
      sessionStorage.setItem('quizTeamId', data.teamId);
      sessionStorage.setItem('quizCategory', data.category);
      sessionStorage.setItem('quizTeamName', teamName);
      navigate('/quiz');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-container flex flex-col items-center justify-center">
      <Link to="/" className="text-slate-400 hover:text-white mb-6 inline-flex items-center gap-2 no-underline transition-colors">
        ← Înapoi acasă
      </Link>

      <div className="glass-card p-8 w-full max-w-md animate-fade-in-up">
        <div className="text-center mb-6">
          <div className="text-4xl mb-2">🧠</div>
          <h1 className="page-title text-2xl">Autentificare Quiz</h1>
          <p className="text-slate-400 text-sm mt-1">Introdu datele echipei tale</p>
        </div>

        {error && (
          <div className="bg-red-500/20 border border-red-500/50 text-red-300 rounded-lg p-3 mb-4 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative" ref={suggestionsRef}>
            <label className="label" htmlFor="quiz-team-name">Numele Echipei</label>
            <input id="quiz-team-name" value={teamName}
              onChange={(e) => setTeamName(e.target.value)}
              onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
              className="input-field" placeholder="Începe să tastezi numele echipei..." required
              autoComplete="off" />
            {showSuggestions && suggestions.length > 0 && (
              <div className="absolute z-50 w-full mt-1 bg-slate-800 border border-slate-600/50 rounded-lg shadow-xl max-h-48 overflow-y-auto">
                {suggestions.map((team, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className="w-full text-left px-4 py-2.5 text-sm text-white hover:bg-slate-700/50 transition-colors border-b border-slate-700/30 last:border-0"
                    onClick={() => handleSelectSuggestion(team)}
                  >
                    <span className="font-medium">{team.name}</span>
                    <span className="ml-2 text-xs px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300">{team.category}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="label" htmlFor="quiz-category">Categoria</label>
            <select id="quiz-category" value={category} onChange={(e) => setCategory(e.target.value)}
              className="select-field" required>
              <option value="">Selectează categoria</option>
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          <div>
            <label className="label" htmlFor="quiz-token">Token Participant (6 caractere)</label>
            <input id="quiz-token" value={token} onChange={(e) => setToken(e.target.value.toUpperCase())}
              className="input-field text-center text-2xl tracking-[0.3em] font-mono"
              placeholder="XXXXXX" maxLength={6} required
              style={{ letterSpacing: '0.3em' }} />
          </div>

          <button type="submit" id="submit-quiz-login" className="btn-accent w-full" disabled={loading}>
            {loading ? 'Se autentifică...' : '🚀 Începe Quizul'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default QuizLogin;
