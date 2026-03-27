import { useState, useEffect } from 'react';
import { apiCall } from './useAdminApi';

function SettingsTab({ showToast }) {
  const [settings, setSettings] = useState({});
  const [settingsDraft, setSettingsDraft] = useState({});

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const data = await apiCall('/api/admin/settings');
      setSettings(data);
    } catch (err) { showToast(err.message, 'error'); }
  };

  // Initialize drafts when settings load
  useEffect(() => {
    if (!settings || Object.keys(settings).length === 0) return;
    const fields = ['registration_start', 'registration_end', 'quiz_start', 'quiz_end'];
    const draft = {};
    fields.forEach(field => {
      const dt = settings[field];
      if (!dt) { draft[field] = { day: '', month: '', year: '', hour: '', minute: '' }; return; }
      const d = new Date(dt);
      if (isNaN(d.getTime())) { draft[field] = { day: '', month: '', year: '', hour: '', minute: '' }; return; }
      draft[field] = {
        day: String(d.getDate()).padStart(2, '0'),
        month: String(d.getMonth() + 1).padStart(2, '0'),
        year: String(d.getFullYear()),
        hour: String(d.getHours()).padStart(2, '0'),
        minute: String(d.getMinutes()).padStart(2, '0'),
      };
    });
    setSettingsDraft(draft);
  }, [settings.registration_start, settings.registration_end, settings.quiz_start, settings.quiz_end]);

  const updateDraft = (field, key, val) => {
    setSettingsDraft(prev => ({
      ...prev,
      [field]: { ...prev[field], [key]: val },
    }));
  };

  const commitDraftField = (field, key) => {
    setSettingsDraft(prev => {
      const parts = { ...prev[field] };
      let v = parseInt(parts[key]);
      if (isNaN(v)) { parts[key] = ''; }
      else if (key === 'day') { v = Math.max(1, Math.min(31, v)); parts[key] = String(v).padStart(2, '0'); }
      else if (key === 'month') { v = Math.max(1, Math.min(12, v)); parts[key] = String(v).padStart(2, '0'); }
      else if (key === 'year') { v = Math.max(2020, Math.min(2099, v)); parts[key] = String(v); }
      else if (key === 'hour') { v = Math.max(0, Math.min(23, v)); parts[key] = String(v).padStart(2, '0'); }
      else if (key === 'minute') { v = Math.max(0, Math.min(59, v)); parts[key] = String(v).padStart(2, '0'); }
      const { day, month, year, hour, minute } = parts;
      if (day && month && year && hour !== '' && minute !== '') {
        const d = new Date(parseInt(year), parseInt(month) - 1, parseInt(day), parseInt(hour), parseInt(minute));
        if (!isNaN(d.getTime())) {
          setSettings(s => ({ ...s, [field]: d.toISOString() }));
        }
      }
      return { ...prev, [field]: parts };
    });
  };

  const saveSettings = async () => {
    const regStart = new Date(settings.registration_start);
    const regEnd = new Date(settings.registration_end);
    const quizStart = new Date(settings.quiz_start);
    const quizEnd = new Date(settings.quiz_end);
    if (regEnd <= regStart) {
      showToast('Sfârșitul Înregistrării nu poate fi înainte de sau egal cu Începutul Înregistrării.', 'error');
      return;
    }
    if (quizEnd <= quizStart) {
      showToast('Sfârșitul Quiz-ului nu poate fi înainte de sau egal cu Începutul Quiz-ului.', 'error');
      return;
    }
    try {
      await apiCall('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });
      showToast('Setări salvate.');
    } catch (err) { showToast(err.message, 'error'); }
  };

  const DateTimeInput = ({ label, field }) => {
    const parts = settingsDraft[field] || { day: '', month: '', year: '', hour: '', minute: '' };
    return (
      <div className="bg-slate-800/40 rounded-xl p-4 border border-slate-700/50">
        <label className="block text-sm font-semibold text-white mb-3">{label}</label>
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400 w-12 flex-shrink-0">Data:</span>
            <div className="flex items-center gap-1">
              <input type="text" inputMode="numeric" maxLength="2" placeholder="ZZ"
                value={parts.day}
                onChange={(e) => updateDraft(field, 'day', e.target.value.replace(/\D/g, '').slice(0, 2))}
                onBlur={() => commitDraftField(field, 'day')}
                className="input-field text-sm py-2 px-2 text-center font-mono font-bold"
                style={{ width: '56px' }} />
              <span className="text-slate-400 text-lg font-bold">/</span>
              <input type="text" inputMode="numeric" maxLength="2" placeholder="LL"
                value={parts.month}
                onChange={(e) => updateDraft(field, 'month', e.target.value.replace(/\D/g, '').slice(0, 2))}
                onBlur={() => commitDraftField(field, 'month')}
                className="input-field text-sm py-2 px-2 text-center font-mono font-bold"
                style={{ width: '56px' }} />
              <span className="text-slate-400 text-lg font-bold">/</span>
              <input type="text" inputMode="numeric" maxLength="4" placeholder="AAAA"
                value={parts.year}
                onChange={(e) => updateDraft(field, 'year', e.target.value.replace(/\D/g, '').slice(0, 4))}
                onBlur={() => commitDraftField(field, 'year')}
                className="input-field text-sm py-2 px-2 text-center font-mono font-bold"
                style={{ width: '76px' }} />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400 w-12 flex-shrink-0">Ora:</span>
            <div className="flex items-center gap-1">
              <input type="text" inputMode="numeric" maxLength="2" placeholder="HH"
                value={parts.hour}
                onChange={(e) => updateDraft(field, 'hour', e.target.value.replace(/\D/g, '').slice(0, 2))}
                onBlur={() => commitDraftField(field, 'hour')}
                className="input-field text-sm py-2 px-2 text-center font-mono font-bold"
                style={{ width: '56px' }} />
              <span className="text-slate-400 text-lg font-bold">:</span>
              <input type="text" inputMode="numeric" maxLength="2" placeholder="MM"
                value={parts.minute}
                onChange={(e) => updateDraft(field, 'minute', e.target.value.replace(/\D/g, '').slice(0, 2))}
                onBlur={() => commitDraftField(field, 'minute')}
                className="input-field text-sm py-2 px-2 text-center font-mono font-bold"
                style={{ width: '56px' }} />
              <span className="text-xs text-slate-500 ml-1">(0-23h)</span>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="glass-card p-6 animate-fade-in-up">
      <h2 className="text-lg font-bold text-white mb-2">Programare Competiție</h2>
      <p className="text-slate-400 text-sm mb-6">Format 24h · Ora locală a sistemului · Valorile se corectează automat la ieșirea din câmp</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <DateTimeInput label="Început Înregistrare" field="registration_start" />
        <DateTimeInput label="Sfârșit Înregistrare" field="registration_end" />
        <DateTimeInput label="Început Quiz" field="quiz_start" />
        <DateTimeInput label="Sfârșit Quiz" field="quiz_end" />
      </div>
      <button onClick={saveSettings} className="btn-primary mt-6" id="save-settings">
        💾 Salvează Setările
      </button>
    </div>
  );
}

export default SettingsTab;
