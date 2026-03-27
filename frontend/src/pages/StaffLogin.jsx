import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';

function StaffLogin() {
  const [name, setName] = useState('');
  const [token, setToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/staff-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, token }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      sessionStorage.setItem('staffFingerprint', data.fingerprint);
      sessionStorage.setItem('staffName', name);
      navigate('/staff-dashboard');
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
          <div className="text-4xl mb-2">👥</div>
          <h1 className="page-title text-2xl">Portal Staff</h1>
          <p className="text-slate-400 text-sm mt-1">Autentificare pentru organizatori</p>
        </div>

        {error && (
          <div className="bg-red-500/20 border border-red-500/50 text-red-300 rounded-lg p-3 mb-4 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label" htmlFor="staff-name">Nume Complet</label>
            <input id="staff-name" value={name} onChange={(e) => setName(e.target.value)}
              className="input-field" placeholder="Numele tău complet" required />
            <p className="text-slate-500 text-xs mt-1">Numele setat de administrator nu poate fi modificat.</p>
          </div>

          <div>
            <label className="label" htmlFor="staff-token">Token Staff (6 caractere)</label>
            <input id="staff-token" value={token} onChange={(e) => setToken(e.target.value.toUpperCase())}
              className="input-field text-center text-2xl tracking-[0.3em] font-mono"
              placeholder="XXXXXX" maxLength={6} required
              style={{ letterSpacing: '0.3em' }} />
          </div>

          <button type="submit" id="submit-staff-login" className="btn-primary w-full" disabled={loading}>
            {loading ? 'Se autentifică...' : '🔐 Autentificare'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default StaffLogin;
