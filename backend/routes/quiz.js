const express = require('express');
const router = express.Router();
const { pool } = require('../db');

// Get quiz questions
router.get('/api/quiz/questions/:category', async (req, res) => {
  try {
    const { fingerprint } = req.query;
    if (!fingerprint) {
      return res.status(401).json({ error: 'Fingerprint lipsă.' });
    }

    const check = await pool.query(
      `SELECT tk.id, tk.team_id FROM tokens tk WHERE tk.session_fingerprint = $1 AND tk.role = 'participant'`,
      [fingerprint]
    );
    if (check.rows.length === 0) {
      return res.status(403).json({ error: 'Sesiune invalidă.' });
    }

    // Block access if team already submitted
    const alreadyDone = await pool.query('SELECT id FROM results WHERE team_id = $1', [check.rows[0].team_id]);
    if (alreadyDone.rows.length > 0) {
      return res.status(403).json({ error: 'Echipa a completat deja quizul.', already_submitted: true });
    }

    const { category } = req.params;
    const result = await pool.query(
      `SELECT id, category, question_text, question_image_url,
              answer_a, answer_a_image_url,
              answer_b, answer_b_image_url,
              answer_c, answer_c_image_url
       FROM questions WHERE category ILIKE $1
       ORDER BY id`,
      [category]
    );

    res.json(result.rows);
  } catch (err) {
    console.error('Questions error:', err);
    res.status(500).json({ error: 'Eroare la încărcarea întrebărilor.' });
  }
});

// Submit quiz
router.post('/api/quiz/submit', async (req, res) => {
  try {
    const { fingerprint, teamId, answers, startTime, endTime } = req.body;

    if (!fingerprint || !teamId || !answers || !startTime || !endTime) {
      return res.status(400).json({ error: 'Date incomplete.' });
    }

    const check = await pool.query(
      `SELECT team_id FROM tokens WHERE session_fingerprint = $1 AND role = 'participant'`,
      [fingerprint]
    );
    if (check.rows.length === 0 || check.rows[0].team_id !== teamId) {
      return res.status(403).json({ error: 'Sesiune invalidă.' });
    }

    const existing = await pool.query('SELECT id FROM results WHERE team_id = $1', [teamId]);
    if (existing.rows.length > 0) {
      return res.status(403).json({ error: 'Rezultatele au fost deja trimise.' });
    }

    const teamResult = await pool.query('SELECT category FROM teams WHERE id = $1', [teamId]);
    if (teamResult.rows.length === 0) {
      return res.status(404).json({ error: 'Echipa nu a fost găsită.' });
    }

    const questions = await pool.query(
      `SELECT id, correct_answer FROM questions WHERE category ILIKE $1 ORDER BY id`,
      [teamResult.rows[0].category]
    );

    let score = 0;
    for (const q of questions.rows) {
      if (answers[q.id] && answers[q.id].toUpperCase() === q.correct_answer) {
        score++;
      }
    }

    const timeTakenMs = new Date(endTime).getTime() - new Date(startTime).getTime();

    await pool.query(
      `INSERT INTO results (team_id, start_time, end_time, score, time_taken_ms)
       VALUES ($1, $2, $3, $4, $5)`,
      [teamId, new Date(startTime), new Date(endTime), score, timeTakenMs]
    );

    // Persist individual answers
    for (const q of questions.rows) {
      const selected = answers[q.id] ? answers[q.id].toUpperCase() : null;
      await pool.query(
        `INSERT INTO team_answers (team_id, question_id, selected_answer) VALUES ($1, $2, $3)
         ON CONFLICT (team_id, question_id) DO UPDATE SET selected_answer = $3`,
        [teamId, q.id, selected]
      );
    }

    res.json({
      message: 'Rezultate trimise cu succes!',
      score,
      total: questions.rows.length,
      timeTakenMs,
    });
  } catch (err) {
    console.error('Submit error:', err);
    res.status(500).json({ error: 'Eroare la trimiterea rezultatelor.' });
  }
});

module.exports = router;
