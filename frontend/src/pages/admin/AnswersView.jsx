import { useState } from 'react';
import { apiCall } from './useAdminApi';

function AnswersView({ teamId, showToast, onBack }) {
  const [answersData, setAnswersData] = useState(null);
  const [loading, setLoading] = useState(true);

  useState(() => {
    const fetchAnswers = async () => {
      try {
        const data = await apiCall(`/api/admin/teams/${teamId}/answers`);
        setAnswersData(data);
      } catch (err) { showToast(err.message, 'error'); }
      setLoading(false);
    };
    fetchAnswers();
  }, [teamId]);

  return (
    <div className="space-y-4 animate-fade-in-up">
      <div className="flex items-center gap-3 mb-2">
        <button onClick={onBack} className="btn-outline text-sm py-1 px-3">← Înapoi la Echipe</button>
        {answersData && (
          <h2 className="text-lg font-bold text-white">
            Răspunsuri: <span className="text-blue-400">{answersData.team.name}</span>
            <span className="ml-2 text-xs px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300">{answersData.team.category}</span>
          </h2>
        )}
      </div>
      {loading && <div className="glass-card p-8 text-center text-slate-400">Se încarcă...</div>}
      {answersData && answersData.answers.length === 0 && (
        <div className="glass-card p-8 text-center text-slate-500">Nu există răspunsuri înregistrate pentru această echipă.</div>
      )}
      {answersData && answersData.answers.map((a, idx) => (
        <div key={a.id} className={`glass-card p-4 border-l-4 ${
          a.selected_answer == null ? 'border-slate-500' : a.is_correct ? 'border-emerald-500' : 'border-red-500'
        }`}>
          <div className="flex items-start gap-3 mb-3">
            <span className={`inline-flex items-center justify-center w-8 h-8 rounded-lg text-sm font-bold flex-shrink-0 ${
              a.selected_answer == null ? 'bg-slate-700 text-slate-400' : a.is_correct ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white'
            }`}>{idx + 1}</span>
            <div className="flex-1">
              <p className="text-white font-medium">{a.question_text}</p>
              {a.question_image_url && (
                <img src={a.question_image_url} alt="" className="mt-2 max-h-32 rounded-lg object-contain" />
              )}
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 ml-11">
            {['A', 'B', 'C'].map(letter => {
              const answerText = a[`answer_${letter.toLowerCase()}`];
              const answerImg = a[`answer_${letter.toLowerCase()}_image_url`];
              const isSelected = a.selected_answer === letter;
              const isCorrect = a.correct_answer === letter;
              let bgClass = 'bg-slate-800/40 border-slate-600/50';
              if (isCorrect && isSelected) bgClass = 'bg-emerald-600/20 border-emerald-500/50 ring-2 ring-emerald-500/30';
              else if (isCorrect) bgClass = 'bg-emerald-600/10 border-emerald-500/30';
              else if (isSelected) bgClass = 'bg-red-600/20 border-red-500/50 ring-2 ring-red-500/30';
              return (
                <div key={letter} className={`p-3 rounded-lg border ${bgClass} transition-all`}>
                  <div className="flex items-center gap-2">
                    <span className={`inline-flex items-center justify-center w-6 h-6 rounded text-xs font-bold ${
                      isCorrect ? 'bg-emerald-600 text-white' : isSelected ? 'bg-red-600 text-white' : 'bg-slate-700 text-slate-400'
                    }`}>{letter}</span>
                    <span className={`text-sm ${isCorrect ? 'text-emerald-300 font-medium' : isSelected ? 'text-red-300' : 'text-slate-400'}`}>
                      {answerText}
                    </span>
                    {isCorrect && <span className="text-xs">✅</span>}
                    {isSelected && !isCorrect && <span className="text-xs">❌</span>}
                  </div>
                  {answerImg && <img src={answerImg} alt="" className="mt-2 max-h-20 rounded object-contain" />}
                </div>
              );
            })}
          </div>
          {a.selected_answer == null && (
            <p className="text-slate-500 text-xs ml-11 mt-2">⚠️ Fără răspuns</p>
          )}
        </div>
      ))}
    </div>
  );
}

export default AnswersView;
