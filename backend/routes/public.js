const express = require('express');
const router = express.Router();
const { pool } = require('../db');
const { getSettings, isWithinWindow } = require('../helpers');

// Public settings (for countdowns)
router.get('/api/settings/public', async (req, res) => {
  try {
    const settings = await getSettings(pool);
    if (!settings) return res.json({});
    res.json({
      registration_start: settings.registration_start,
      registration_end: settings.registration_end,
      quiz_start: settings.quiz_start,
      quiz_end: settings.quiz_end,
    });
  } catch (err) {
    res.status(500).json({ error: 'Eroare la setări.' });
  }
});

// Public team search (autocomplete)
router.get('/api/teams/search', async (req, res) => {
  try {
    const { q } = req.query;
    if (!q || q.trim().length < 1) {
      return res.json([]);
    }
    const result = await pool.query(
      `SELECT name, category FROM teams
       WHERE LOWER(TRANSLATE(name, 'șşȘŞțţȚŢăĂîÎâÂ', 'ssSSttTTaAiIaA')) LIKE LOWER(TRANSLATE($1, 'șşȘŞțţȚŢăĂîÎâÂ', 'ssSSttTTaAiIaA'))
       ORDER BY name LIMIT 10`,
      [`%${q.trim()}%`]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Team search error:', err);
    res.status(500).json({ error: 'Eroare la căutare.' });
  }
});

// Leaderboard
router.get('/api/leaderboard', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT t.name, t.category, r.score, r.time_taken_ms, r.end_time
       FROM results r
       JOIN teams t ON t.id = r.team_id
       ORDER BY r.score DESC, r.time_taken_ms ASC`
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Leaderboard error:', err);
    res.status(500).json({ error: 'Eroare la clasament.' });
  }
});

module.exports = router;
