import { useState, useEffect } from 'react';
import { CATEGORIES, apiCall } from './useAdminApi';

function QuestionsTab({ showToast }) {
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [qForm, setQForm] = useState({
    category: '', question_text: '', answer_a: '', answer_b: '', answer_c: '', correct_answer: '',
  });
  const [editingQ, setEditingQ] = useState(null);
  const [editingQImages, setEditingQImages] = useState({});
  const [removeImages, setRemoveImages] = useState({});
  const [categoryFilter, setCategoryFilter] = useState('');

  useEffect(() => { fetchQuestions(); }, [categoryFilter]);

  const fetchQuestions = async () => {
    try {
      const url = categoryFilter
        ? `/api/admin/questions?category=${encodeURIComponent(categoryFilter)}`
        : '/api/admin/questions';
      const data = await apiCall(url);
      setQuestions(data);
    } catch (err) { showToast(err.message, 'error'); }
  };

  const handleAddQuestion = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const formData = new FormData();
      Object.keys(qForm).forEach(key => formData.set(key, qForm[key]));
      const formEl = e.target;
      const fileFields = ['question_image', 'answer_a_image', 'answer_b_image', 'answer_c_image'];
      fileFields.forEach(field => {
        const input = formEl.querySelector(`[name="${field}"]`);
        if (input && input.files && input.files[0]) formData.set(field, input.files[0]);
      });
      if (editingQ) {
        Object.entries(removeImages).forEach(([key, val]) => { if (val) formData.set(key, 'true'); });
      }
      if (editingQ) {
        await apiCall(`/api/admin/questions/${editingQ}`, { method: 'PUT', body: formData });
        showToast('Întrebare actualizată.');
        setEditingQ(null); setEditingQImages({}); setRemoveImages({});
      } else {
        await apiCall('/api/admin/questions', { method: 'POST', body: formData });
        showToast('Întrebare adăugată.');
      }
      setQForm({ category: '', question_text: '', answer_a: '', answer_b: '', answer_c: '', correct_answer: '' });
      fileFields.forEach(field => { const input = formEl.querySelector(`[name="${field}"]`); if (input) input.value = ''; });
      fetchQuestions();
    } catch (err) { showToast(err.message, 'error'); }
    setLoading(false);
  };

  const deleteQuestion = async (id) => {
    if (!confirm('Ștergi întrebarea?')) return;
    try {
      await apiCall(`/api/admin/questions/${id}`, { method: 'DELETE' });
      showToast('Întrebare ștearsă.');
      fetchQuestions();
    } catch (err) { showToast(err.message, 'error'); }
  };

  const startEditQuestion = (q) => {
    setEditingQ(q.id);
    setQForm({
      category: q.category, question_text: q.question_text,
      answer_a: q.answer_a, answer_b: q.answer_b, answer_c: q.answer_c,
      correct_answer: q.correct_answer,
    });
    setEditingQImages({
      question_image: q.question_image_url,
      answer_a_image: q.answer_a_image_url,
      answer_b_image: q.answer_b_image_url,
      answer_c_image: q.answer_c_image_url,
    });
    setRemoveImages({});
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="glass-card p-6">
        <h2 className="text-lg font-bold text-white mb-4">
          {editingQ ? 'Editează Întrebarea' : 'Adaugă Întrebare Nouă'}
        </h2>
        <form onSubmit={handleAddQuestion} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Categorie</label>
              <select value={qForm.category} onChange={(e) => setQForm({...qForm, category: e.target.value})}
                className="select-field" required>
                <option value="">Selectează</option>
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Răspuns Corect</label>
              <select value={qForm.correct_answer} onChange={(e) => setQForm({...qForm, correct_answer: e.target.value})}
                className="select-field" required>
                <option value="">Selectează</option>
                <option value="A">A</option><option value="B">B</option><option value="C">C</option>
              </select>
            </div>
          </div>

          <div>
            <label className="label">Textul Întrebării</label>
            <textarea value={qForm.question_text} onChange={(e) => setQForm({...qForm, question_text: e.target.value})}
              className="input-field" rows="3" required />
          </div>

          <div>
            <label className="label">Imagine Întrebare (opțional)</label>
            {editingQ && editingQImages.question_image && !removeImages.remove_question_image && (
              <div className="flex items-center gap-2 mb-2 bg-slate-800/50 p-2 rounded-lg">
                <span className="text-xs text-slate-400 truncate flex-1">📎 {editingQImages.question_image.split('/').pop()}</span>
                <button type="button" onClick={() => setRemoveImages({...removeImages, remove_question_image: true})}
                  className="text-xs px-2 py-0.5 bg-red-600/20 text-red-300 rounded hover:bg-red-600/40">✕ Șterge</button>
              </div>
            )}
            {removeImages.remove_question_image && (
              <div className="flex items-center gap-2 mb-2 bg-amber-900/20 p-2 rounded-lg">
                <span className="text-xs text-amber-400">Imaginea va fi ștearsă la salvare</span>
                <button type="button" onClick={() => setRemoveImages({...removeImages, remove_question_image: false})}
                  className="text-xs px-2 py-0.5 bg-slate-600/20 text-slate-300 rounded hover:bg-slate-600/40">Anulează</button>
              </div>
            )}
            <input type="file" name="question_image" accept="image/*"
              className="input-field text-sm file:mr-4 file:py-1 file:px-3 file:rounded-md file:border-0 file:bg-blue-600/30 file:text-blue-300 file:cursor-pointer" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {['A', 'B', 'C'].map(letter => {
              const imgKey = `answer_${letter.toLowerCase()}_image`;
              const removeKey = `remove_${imgKey}`;
              return (
                <div key={letter}>
                  <label className="label">Răspuns {letter}</label>
                  <input value={qForm[`answer_${letter.toLowerCase()}`]}
                    onChange={(e) => setQForm({...qForm, [`answer_${letter.toLowerCase()}`]: e.target.value})}
                    className="input-field" required />
                  {editingQ && editingQImages[imgKey] && !removeImages[removeKey] && (
                    <div className="flex items-center gap-2 mt-1 bg-slate-800/50 p-1.5 rounded">
                      <span className="text-xs text-slate-400 truncate flex-1">📎 {editingQImages[imgKey].split('/').pop()}</span>
                      <button type="button" onClick={() => setRemoveImages({...removeImages, [removeKey]: true})}
                        className="text-xs px-1.5 py-0.5 bg-red-600/20 text-red-300 rounded hover:bg-red-600/40">✕</button>
                    </div>
                  )}
                  {removeImages[removeKey] && (
                    <div className="flex items-center gap-2 mt-1 bg-amber-900/20 p-1.5 rounded">
                      <span className="text-xs text-amber-400">Se va șterge</span>
                      <button type="button" onClick={() => setRemoveImages({...removeImages, [removeKey]: false})}
                        className="text-xs px-1.5 py-0.5 bg-slate-600/20 text-slate-300 rounded">Anulează</button>
                    </div>
                  )}
                  <input type="file" name={`answer_${letter.toLowerCase()}_image`} accept="image/*"
                    className="input-field text-xs mt-2 file:mr-2 file:py-0.5 file:px-2 file:rounded file:border-0 file:bg-slate-700 file:text-slate-300 file:cursor-pointer file:text-xs" />
                </div>
              );
            })}
          </div>

          <div className="flex gap-3">
            <button type="submit" className="btn-primary" disabled={loading}>
              {editingQ ? 'Salvează Modificările' : '➕ Adaugă Întrebarea'}
            </button>
            {editingQ && (
              <button type="button" onClick={() => {
                setEditingQ(null); setEditingQImages({}); setRemoveImages({});
                setQForm({ category: '', question_text: '', answer_a: '', answer_b: '', answer_c: '', correct_answer: '' });
              }} className="btn-outline">
                Anulează
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="glass-card overflow-hidden">
        <div className="p-4 border-b border-slate-700/50 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-white">Întrebări ({questions.length})</h2>
          <div className="flex gap-2">
            <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}
              className="select-field text-sm py-1 px-3 w-auto">
              <option value="">Toate categoriile</option>
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <button onClick={fetchQuestions} className="btn-outline text-sm py-1 px-3">🔄</button>
          </div>
        </div>
        <div className="divide-y divide-slate-700/30">
          {questions.map(q => (
            <div key={q.id} className="p-4 hover:bg-slate-700/20 transition-colors">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-mono text-slate-500">#{q.id}</span>
                    <span className="px-2 py-0.5 rounded-full text-xs bg-blue-500/20 text-blue-300">{q.category}</span>
                    <span className="px-2 py-0.5 rounded-full text-xs bg-emerald-500/20 text-emerald-300">Corect: {q.correct_answer}</span>
                    {q.question_image_url && <span className="text-xs text-slate-500">📎 Imagine</span>}
                  </div>
                  <p className="text-white text-sm mb-2">{q.question_text}</p>
                  <div className="grid grid-cols-3 gap-2 text-xs text-slate-400">
                    <span>A: {q.answer_a} {q.answer_a_image_url && '📎'}</span>
                    <span>B: {q.answer_b} {q.answer_b_image_url && '📎'}</span>
                    <span>C: {q.answer_c} {q.answer_c_image_url && '📎'}</span>
                  </div>
                </div>
                <div className="flex gap-1 flex-shrink-0">
                  <button onClick={() => startEditQuestion(q)}
                    className="text-xs px-2 py-1 bg-blue-600/20 text-blue-300 rounded hover:bg-blue-600/40 transition-colors">✏️</button>
                  <button onClick={() => deleteQuestion(q.id)}
                    className="text-xs px-2 py-1 bg-red-600/20 text-red-300 rounded hover:bg-red-600/40 transition-colors">🗑️</button>
                </div>
              </div>
            </div>
          ))}
          {questions.length === 0 && (
            <div className="p-8 text-center text-slate-500">Nicio întrebare.</div>
          )}
        </div>
      </div>
    </div>
  );
}

export default QuestionsTab;
