import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

function Quiz() {
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [startTime, setStartTime] = useState(null);
  const [elapsed, setElapsed] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const timerRef = useRef(null);
  const navigate = useNavigate();

  const fingerprint = sessionStorage.getItem('quizFingerprint');
  const teamId = parseInt(sessionStorage.getItem('quizTeamId'));
  const category = sessionStorage.getItem('quizCategory');
  const teamName = sessionStorage.getItem('quizTeamName');

  useEffect(() => {
    if (!fingerprint || !teamId) {
      navigate('/quiz-login');
      return;
    }
    fetchQuestions();
  }, []);

  const fetchQuestions = async () => {
    try {
      const res = await fetch(`/api/quiz/questions/${encodeURIComponent(category)}?fingerprint=${fingerprint}`);
      const data = await res.json();
      if (!res.ok) {
        // If already submitted, clear session and redirect to leaderboard
        if (data.already_submitted || (data.error && data.error.includes('completat deja'))) {
          sessionStorage.removeItem('quizFingerprint');
          sessionStorage.removeItem('quizTeamId');
          sessionStorage.removeItem('quizCategory');
          sessionStorage.removeItem('quizTeamName');
          navigate('/leaderboard');
          return;
        }
        throw new Error(data.error);
      }

      setQuestions(data);
      const now = new Date().toISOString();
      setStartTime(now);
      setLoading(false);
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  // High-precision timer (10ms interval)
  useEffect(() => {
    if (startTime && !submitted) {
      const start = Date.now();
      timerRef.current = setInterval(() => {
        setElapsed(Date.now() - start);
      }, 10);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [startTime, submitted]);

  const formatTime = useCallback((ms) => {
    const minutes = Math.floor(ms / 60000);
    const seconds = Math.floor((ms % 60000) / 1000);
    const millis = ms % 1000;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}:${String(millis).padStart(3, '0')}`;
  }, []);

  const selectAnswer = (questionId, answer) => {
    setAnswers({ ...answers, [questionId]: answer });
  };

  const handleSubmit = async () => {
    if (Object.keys(answers).length < questions.length) {
      if (!confirm('Nu ai răspuns la toate întrebările. Ești sigur că vrei să trimiți?')) return;
    }

    const endTime = new Date().toISOString();
    if (timerRef.current) clearInterval(timerRef.current);
    setSubmitted(true);

    try {
      const res = await fetch('/api/quiz/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fingerprint, teamId, answers, startTime, endTime }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setResult(data);
      // Clear session so back-button can't re-enter quiz
      sessionStorage.removeItem('quizFingerprint');
      sessionStorage.removeItem('quizTeamId');
      sessionStorage.removeItem('quizCategory');
    } catch (err) {
      setError(err.message);
      setSubmitted(false);
      // Restart timer
      timerRef.current = setInterval(() => {
        setElapsed((prev) => prev + 10);
      }, 10);
    }
  };

  if (loading) {
    return (
      <div className="page-container flex items-center justify-center">
        <div className="glass-card p-8 text-center">
          <div className="text-4xl animate-spin mb-4">⏳</div>
          <p className="text-slate-400">Se încarcă întrebările...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-container flex items-center justify-center">
        <div className="glass-card p-8 text-center">
          <div className="text-4xl mb-4">❌</div>
          <p className="text-red-400">{error}</p>
          <button onClick={() => navigate('/quiz-login')} className="btn-outline mt-4">
            Înapoi la Autentificare
          </button>
        </div>
      </div>
    );
  }

  // Results screen
  if (result) {
    const percentage = Math.round((result.score / result.total) * 100);
    return (
      <div className="page-container flex flex-col items-center justify-center">
        <div className="glass-card p-8 w-full max-w-lg text-center animate-fade-in-up">
          <div className="text-6xl mb-4">
            {percentage >= 80 ? '🏆' : percentage >= 50 ? '👍' : '💪'}
          </div>
          <h1 className="page-title text-3xl gradient-text mb-2">Quiz Finalizat!</h1>
          <p className="text-slate-400 mb-6">Echipa: {teamName}</p>

          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="glass-card-lighter p-4">
              <p className="text-sm text-slate-400">Scor</p>
              <p className="text-3xl font-bold text-amber-400">{result.score}/{result.total}</p>
            </div>
            <div className="glass-card-lighter p-4">
              <p className="text-sm text-slate-400">Timp</p>
              <p className="text-3xl font-bold text-blue-400">{formatTime(result.timeTakenMs)}</p>
            </div>
          </div>

          <div className="w-full bg-slate-700 rounded-full h-3 mb-6">
            <div
              className="h-3 rounded-full transition-all duration-1000 gradient-bg-accent"
              style={{ width: `${percentage}%` }}
            />
          </div>

          <button onClick={() => navigate('/leaderboard')} className="btn-primary">
            🏆 Vezi Clasamentul
          </button>
        </div>
      </div>
    );
  }

  // Quiz interface
  const question = questions[currentIndex];
  const answerOptions = [
    { key: 'A', text: question?.answer_a, image: question?.answer_a_image_url },
    { key: 'B', text: question?.answer_b, image: question?.answer_b_image_url },
    { key: 'C', text: question?.answer_c, image: question?.answer_c_image_url },
  ];

  return (
    <div className="page-container max-w-2xl">
      {/* Timer */}
      <div className="timer-display mb-6" id="quiz-timer">
        {formatTime(elapsed)}
      </div>

      {/* Progress */}
      <div className="flex items-center justify-between mb-4">
        <span className="text-slate-400 text-sm">
          Întrebarea {currentIndex + 1} din {questions.length}
        </span>
        <span className="text-slate-400 text-sm">
          {Object.keys(answers).length}/{questions.length} răspunse
        </span>
      </div>
      <div className="w-full bg-slate-700 rounded-full h-2 mb-6">
        <div
          className="h-2 rounded-full gradient-bg-primary transition-all duration-300"
          style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
        />
      </div>

      {/* Question */}
      {question && (
        <div className="glass-card p-6 mb-6 animate-fade-in-up" key={question.id}>
          <h2 className="text-lg font-semibold text-white mb-4">{question.question_text}</h2>

          {question.question_image_url && (
            <div className="mb-4 rounded-lg overflow-hidden">
              <img src={question.question_image_url} alt="Întrebare" className="w-full max-h-64 object-contain bg-slate-900" />
            </div>
          )}

          <div className="space-y-3">
            {answerOptions.map((opt) => (
              <button
                key={opt.key}
                id={`answer-${opt.key}`}
                onClick={() => selectAnswer(question.id, opt.key)}
                className={`w-full text-left p-4 rounded-xl transition-all duration-200 border ${
                  answers[question.id] === opt.key
                    ? 'border-blue-500 bg-blue-600/20 ring-2 ring-blue-500/30'
                    : 'border-slate-600/50 bg-slate-800/40 hover:border-slate-500 hover:bg-slate-700/40'
                }`}
              >
                <div className="flex items-start gap-3">
                  <span className={`inline-flex items-center justify-center w-8 h-8 rounded-lg text-sm font-bold flex-shrink-0 ${
                    answers[question.id] === opt.key
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-700 text-slate-300'
                  }`}>
                    {opt.key}
                  </span>
                  <div className="flex-1">
                    <span className="text-white">{opt.text}</span>
                    {opt.image && (
                      <img src={opt.image} alt={`Răspuns ${opt.key}`} className="mt-2 max-h-32 rounded-lg object-contain" />
                    )}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Navigation */}
      <div className="flex items-center justify-between gap-4">
        <button
          onClick={() => setCurrentIndex(Math.max(0, currentIndex - 1))}
          disabled={currentIndex === 0}
          className="btn-outline flex-1"
          id="prev-question"
        >
          ← Anterioară
        </button>

        {currentIndex < questions.length - 1 ? (
          <button
            onClick={() => setCurrentIndex(currentIndex + 1)}
            className="btn-primary flex-1"
            id="next-question"
          >
            Următoarea →
          </button>
        ) : (
          <button onClick={handleSubmit} className="btn-accent flex-1" id="submit-quiz">
            ✅ Trimite Răspunsurile
          </button>
        )}
      </div>

      {/* Question Navigation Dots */}
      <div className="flex flex-wrap justify-center gap-2 mt-6">
        {questions.map((q, i) => (
          <button
            key={q.id}
            onClick={() => setCurrentIndex(i)}
            className={`w-8 h-8 rounded-lg text-xs font-bold transition-all ${
              i === currentIndex
                ? 'bg-blue-600 text-white scale-110'
                : answers[q.id]
                ? 'bg-emerald-600/50 text-emerald-300'
                : 'bg-slate-700 text-slate-400 hover:bg-slate-600'
            }`}
          >
            {i + 1}
          </button>
        ))}
      </div>
    </div>
  );
}

export default Quiz;
