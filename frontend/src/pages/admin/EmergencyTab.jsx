import { useState } from 'react';
import { apiCall } from './useAdminApi';

function EmergencyTab({ showToast }) {
  const regenerateAllTokens = async () => {
    const confirmation = prompt('Tastați "Yes" pentru a regenera TOȚI tokenii:');
    if (!confirmation) return;
    try {
      const data = await apiCall('/api/admin/emergency/regenerate-all-tokens', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirmation }),
      });
      showToast(data.message);
    } catch (err) { showToast(err.message, 'error'); }
  };

  const resetAllScores = async () => {
    const confirmation = prompt('Tastați "Yes" pentru a reseta TOATE scorurile:');
    if (!confirmation) return;
    try {
      const data = await apiCall('/api/admin/emergency/reset-all-scores', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirmation }),
      });
      showToast(data.message);
    } catch (err) { showToast(err.message, 'error'); }
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="glass-card p-6 border border-red-500/30">
        <h2 className="text-lg font-bold text-red-400 mb-2">⚠️ Acțiuni de Urgență</h2>
        <p className="text-slate-400 text-sm mb-6">Aceste acțiuni sunt ireversibile. Folosiți-le cu atenție.</p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button onClick={regenerateAllTokens} className="btn-danger" id="regen-all-tokens">
            🔄 Regenerează TOȚI Tokenii
          </button>
          <button onClick={resetAllScores} className="btn-danger" id="reset-all-scores">
            🗑️ Resetează TOATE Scorurile
          </button>
        </div>
      </div>

      <div className="glass-card p-6">
        <h2 className="text-lg font-bold text-white mb-4">Acțiuni Rapide per Echipă</h2>
        <p className="text-slate-400 text-sm mb-4">Folosiți tab-urile Echipe sau Tokeni pentru acțiuni specifice.</p>
        <div className="text-slate-500 text-sm">
          <ul className="space-y-2 list-disc list-inside">
            <li><strong>Deblochează Dispozitiv</strong> — Tab Tokeni → butonul "Deblochează"</li>
            <li><strong>Regenerează Token</strong> — Tab Tokeni → butonul "Regenerează"</li>
            <li><strong>Resetează Scor</strong> — Tab Echipe → butonul "Reset"</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

export default EmergencyTab;
