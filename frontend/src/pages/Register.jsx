import { useState } from 'react';
import { Link } from 'react-router-dom';

const CATEGORIES = ['Junior', 'Open', 'Family', 'Seniori', 'Veterani', 'Elite', 'Feminin'];
const ROMANIAN_NAME_REGEX = /^[a-zA-ZăîâșțĂÎÂȘȚ\s\-]*$/;

function Register() {
  const [form, setForm] = useState({
    name: '', category: '', club_name: '',
    member1_name: '', member2_name: '', member3_name: '',
    phone_number: '',
  });
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const [nameErrors, setNameErrors] = useState({});

  const showToast = (message, type = 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleNameChange = (e) => {
    const { name, value } = e.target;
    // Only allow Romanian characters, spaces, and hyphens
    if (value === '' || ROMANIAN_NAME_REGEX.test(value)) {
      setForm({ ...form, [name]: value });
      setNameErrors({ ...nameErrors, [name]: '' });
    } else {
      setNameErrors({ ...nameErrors, [name]: 'Doar litere românești, spații și cratime' });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    // Validate names before submitting
    const nameFields = ['member1_name', 'member2_name', 'member3_name'];
    for (const field of nameFields) {
      if (!ROMANIAN_NAME_REGEX.test(form[field])) {
        showToast('Numele membrilor pot conține doar litere românești, spații și cratime.');
        setLoading(false);
        return;
      }
    }

    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      showToast(data.message, 'success');
      setForm({ name: '', category: '', club_name: '', member1_name: '', member2_name: '', member3_name: '', phone_number: '' });
    } catch (err) {
      showToast(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-container flex flex-col items-center">
      {toast && (
        <div className={`toast toast-${toast.type}`}>{toast.message}</div>
      )}

      <Link to="/" className="text-slate-400 hover:text-white mb-6 inline-flex items-center gap-2 no-underline transition-colors">
        ← Înapoi acasă
      </Link>

      <div className="glass-card p-8 w-full max-w-lg animate-fade-in-up">
        <div className="text-center mb-6">
          <div className="text-4xl mb-2">📝</div>
          <h1 className="page-title text-2xl">Înregistrare Echipă</h1>
          <p className="text-slate-400 text-sm mt-1">Completează formularul pentru a te înscrie</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label" htmlFor="name">Numele Echipei *</label>
            <input id="name" name="name" value={form.name} onChange={handleChange}
              className="input-field" placeholder="Ex: Vulturii Munților" required />
          </div>

          <div>
            <label className="label" htmlFor="category">Categoria *</label>
            <select id="category" name="category" value={form.category} onChange={handleChange}
              className="select-field" required>
              <option value="">Selectează categoria</option>
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          <div>
            <label className="label" htmlFor="club_name">Numele Clubului</label>
            <input id="club_name" name="club_name" value={form.club_name} onChange={handleChange}
              className="input-field" placeholder="Opțional" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label" htmlFor="member1_name">Membru 1 *</label>
              <input id="member1_name" name="member1_name" value={form.member1_name} onChange={handleNameChange}
                className={`input-field ${nameErrors.member1_name ? 'border-red-500/50' : ''}`} required />
              {nameErrors.member1_name && (
                <p className="text-red-400 text-xs mt-1">{nameErrors.member1_name}</p>
              )}
            </div>
            <div>
              <label className="label" htmlFor="member2_name">Membru 2 *</label>
              <input id="member2_name" name="member2_name" value={form.member2_name} onChange={handleNameChange}
                className={`input-field ${nameErrors.member2_name ? 'border-red-500/50' : ''}`} required />
              {nameErrors.member2_name && (
                <p className="text-red-400 text-xs mt-1">{nameErrors.member2_name}</p>
              )}
            </div>
          </div>

          <div>
            <label className="label" htmlFor="member3_name">Membru 3 *</label>
            <input id="member3_name" name="member3_name" value={form.member3_name} onChange={handleNameChange}
              className={`input-field ${nameErrors.member3_name ? 'border-red-500/50' : ''}`} required />
            {nameErrors.member3_name && (
              <p className="text-red-400 text-xs mt-1">{nameErrors.member3_name}</p>
            )}
          </div>

          <div>
            <label className="label" htmlFor="phone_number">Telefon</label>
            <input id="phone_number" name="phone_number" value={form.phone_number} onChange={handleChange}
              className="input-field" placeholder="+40712345678" />
          </div>

          <button type="submit" id="submit-register" className="btn-primary w-full mt-2" disabled={loading}>
            {loading ? 'Se procesează...' : '🚀 Înregistrează Echipa'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default Register;
