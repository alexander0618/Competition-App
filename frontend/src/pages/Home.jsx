import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

function Home() {
  const [settings, setSettings] = useState(null);
  const [now, setNow] = useState(new Date());

  // Fetch public settings for countdown
  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const res = await fetch('/api/settings/public');
        const data = await res.json();
        if (res.ok && data.registration_start) {
          setSettings(data);
        }
      } catch { /* ignore */ }
    };
    fetchSettings();
  }, []);

  // Update time every second
  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  const formatCountdown = (ms) => {
    if (ms <= 0) return '00:00:00';
    const totalSecs = Math.floor(ms / 1000);
    const hours = Math.floor(totalSecs / 3600);
    const mins = Math.floor((totalSecs % 3600) / 60);
    const secs = totalSecs % 60;
    return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const getCountdownInfo = (startStr, endStr, labelStart, labelEnd, labelEnded) => {
    if (!startStr || !endStr) return null;
    const start = new Date(startStr);
    const end = new Date(endStr);
    const diffToStart = start.getTime() - now.getTime();
    const diffToEnd = end.getTime() - now.getTime();

    if (diffToStart > 0) {
      return { text: `${labelStart}`, countdown: formatCountdown(diffToStart), color: 'text-blue-400', icon: '⏳' };
    } else if (diffToEnd > 0) {
      return { text: `${labelEnd}`, countdown: formatCountdown(diffToEnd), color: 'text-emerald-400', icon: '🟢' };
    } else {
      return { text: labelEnded, countdown: null, color: 'text-slate-500', icon: '⏹️' };
    }
  };

  const regInfo = settings ? getCountdownInfo(
    settings.registration_start, settings.registration_end,
    'Înregistrarea va începe în', 'Înregistrarea se va încheia în', 'Înregistrarea s-a încheiat'
  ) : null;

  const quizInfo = settings ? getCountdownInfo(
    settings.quiz_start, settings.quiz_end,
    'Testul va începe în', 'Testul se va încheia în', 'Testul s-a încheiat'
  ) : null;

  const cards = [
    {
      id: 'register',
      title: 'Înregistrare',
      desc: 'Înregistrează-ți echipa pentru competiție',
      icon: '📝',
      link: '/register',
      gradient: 'from-blue-600 to-blue-400',
    },
    {
      id: 'quiz',
      title: 'Quiz',
      desc: 'Accesează quizul competiției',
      icon: '🧠',
      link: '/quiz-login',
      gradient: 'from-amber-600 to-amber-400',
    },
    {
      id: 'staff',
      title: 'Portal Staff',
      desc: 'Autentificare pentru organizatori',
      icon: '👥',
      link: '/staff-login',
      gradient: 'from-emerald-600 to-emerald-400',
    },
    {
      id: 'leaderboard',
      title: 'Clasament',
      desc: 'Vezi rezultatele live',
      icon: '🏆',
      link: '/leaderboard',
      gradient: 'from-purple-600 to-purple-400',
    },
  ];

  return (
    <div className="page-container flex flex-col items-center justify-center">
      {/* Hero */}
      <div className="text-center mb-8 animate-fade-in-up">
        <div className="text-6xl mb-4">🏔️</div>
        <h1 className="page-title gradient-text text-5xl md:text-6xl">
          Ștafeta Munților
        </h1>
        <p className="page-subtitle mt-4 text-lg">
          Sistemul de Management al Competiției
        </p>
        <div className="w-24 h-1 mx-auto mt-2 rounded-full gradient-bg-accent" />
      </div>

      {/* Countdown Timers */}
      {settings && (regInfo || quizInfo) && (
        <div className="w-full max-w-2xl mb-8 animate-fade-in-up" style={{ animationDelay: '100ms' }}>
          <div className="glass-card p-6 space-y-4">
            {regInfo && (
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <div className="flex items-center gap-2">
                  <span className="text-xl">{regInfo.icon}</span>
                  <span className={`text-sm font-medium ${regInfo.color}`}>{regInfo.text}</span>
                </div>
                {regInfo.countdown ? (
                  <span className={`font-mono text-2xl font-bold ${regInfo.color} tracking-wider`}>
                    {regInfo.countdown}
                  </span>
                ) : (
                  <span className="text-slate-500 text-sm">—</span>
                )}
              </div>
            )}
            {regInfo && quizInfo && <div className="border-t border-slate-700/50" />}
            {quizInfo && (
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <div className="flex items-center gap-2">
                  <span className="text-xl">{quizInfo.icon}</span>
                  <span className={`text-sm font-medium ${quizInfo.color}`}>{quizInfo.text}</span>
                </div>
                {quizInfo.countdown ? (
                  <span className={`font-mono text-2xl font-bold ${quizInfo.color} tracking-wider`}>
                    {quizInfo.countdown}
                  </span>
                ) : (
                  <span className="text-slate-500 text-sm">—</span>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Navigation Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 w-full max-w-2xl">
        {cards.map((card, i) => (
          <Link
            key={card.id}
            to={card.link}
            id={`nav-${card.id}`}
            className="glass-card p-6 hover:scale-105 transition-all duration-300 cursor-pointer group no-underline"
            style={{ animationDelay: `${(i + 2) * 100}ms`, animation: 'fadeInUp 0.5s ease-out forwards', opacity: 0 }}
          >
            <div className="text-4xl mb-3">{card.icon}</div>
            <h2 className="text-xl font-bold text-white mb-2 font-[var(--font-heading)] group-hover:text-blue-400 transition-colors">
              {card.title}
            </h2>
            <p className="text-sm text-slate-400">{card.desc}</p>
            <div className="mt-4 flex items-center text-sm text-blue-400 opacity-0 group-hover:opacity-100 transition-opacity">
              Accesează →
            </div>
          </Link>
        ))}
      </div>

      {/* Footer */}
      <div className="mt-16 text-center text-slate-600 text-sm">
        <p>© 2026 Ștafeta Munților • Toate drepturile rezervate</p>
      </div>
    </div>
  );
}

export default Home;
