import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import Register from './pages/Register';
import QuizLogin from './pages/QuizLogin';
import Quiz from './pages/Quiz';
import StaffLogin from './pages/StaffLogin';
import StaffDashboard from './pages/StaffDashboard';
import Leaderboard from './pages/Leaderboard';
import AdminDashboard from './pages/AdminDashboard';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/register" element={<Register />} />
        <Route path="/quiz-login" element={<QuizLogin />} />
        <Route path="/quiz" element={<Quiz />} />
        <Route path="/staff-login" element={<StaffLogin />} />
        <Route path="/staff-dashboard" element={<StaffDashboard />} />
        <Route path="/leaderboard" element={<Leaderboard />} />
        <Route path="/admin-secret-2026" element={<AdminDashboard />} />
      </Routes>
    </Router>
  );
}

export default App;
