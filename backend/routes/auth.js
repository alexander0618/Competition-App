const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { pool } = require('../db');
const { getSettings, isWithinWindow } = require('../helpers');

// Staff login
router.post('/api/staff-login', async (req, res) => {
  try {
    let { name, token } = req.body;
    name = name?.trim();
    token = token?.trim();
    if (!name || !token) {
      return res.status(400).json({ error: 'Nume și token obligatorii.' });
    }

    const tokenUpper = token.toUpperCase();
    const result = await pool.query(
      `SELECT * FROM tokens WHERE token_string = $1 AND role = 'staff'`,
      [tokenUpper]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Token invalid sau nu este de tip staff.' });
    }

    const tokenRow = result.rows[0];

    if (tokenRow.staff_name && tokenRow.staff_name.trim().toLowerCase() !== name.trim().toLowerCase()) {
      return res.status(403).json({ error: 'Numele nu corespunde cu cel setat de administrator pentru acest token.' });
    }

    const fingerprint = uuidv4();
    await pool.query(
      `UPDATE tokens SET session_fingerprint = $1, staff_name = COALESCE(staff_name, $2) WHERE id = $3`,
      [fingerprint, name, tokenRow.id]
    );

    res.json({ message: 'Autentificare reușită.', fingerprint, tokenId: tokenRow.id });
  } catch (err) {
    console.error('Staff login error:', err);
    res.status(500).json({ error: 'Eroare la autentificare.' });
  }
});

// Quiz login
router.post('/api/quiz-login', async (req, res) => {
  try {
    const settings = await getSettings(pool);
    if (!isWithinWindow(settings, 'quiz_start', 'quiz_end')) {
      return res.status(403).json({ error: 'Quizul nu este disponibil în acest moment.' });
    }

    let { team_name, category, token } = req.body;
    team_name = team_name?.trim();
    category = category?.trim();
    token = token?.trim();
    if (!team_name || !category || !token) {
      return res.status(400).json({ error: 'Toate câmpurile sunt obligatorii.' });
    }

    const tokenUpper = token.toUpperCase();

    const teamResult = await pool.query(
      `SELECT id, category FROM teams WHERE LOWER(TRANSLATE(name, 'șşȘŞțţȚŢăĂîÎâÂ', 'ssSSttTTaAiIaA')) = LOWER(TRANSLATE($1, 'șşȘŞțţȚŢăĂîÎâÂ', 'ssSSttTTaAiIaA'))`,
      [team_name]
    );
    if (teamResult.rows.length === 0) {
      return res.status(404).json({ error: 'Echipa nu a fost găsită.' });
    }

    const team = teamResult.rows[0];
    if (team.category.toLowerCase() !== category.toLowerCase()) {
      return res.status(400).json({ error: 'Categoria nu corespunde cu echipa.' });
    }

    const tokenResult = await pool.query(
      `SELECT * FROM tokens WHERE token_string = $1 AND role = 'participant' AND team_id = $2`,
      [tokenUpper, team.id]
    );
    if (tokenResult.rows.length === 0) {
      return res.status(404).json({ error: 'Token invalid.' });
    }

    const tokenRow = tokenResult.rows[0];
    if (tokenRow.is_used && tokenRow.session_fingerprint) {
      return res.status(403).json({ error: 'Acest token a fost deja folosit pe alt dispozitiv.' });
    }

    const existingResult = await pool.query(
      `SELECT id FROM results WHERE team_id = $1`,
      [team.id]
    );
    if (existingResult.rows.length > 0) {
      return res.status(403).json({ error: 'Echipa a completat deja quizul.' });
    }

    const fingerprint = uuidv4();
    await pool.query(
      `UPDATE tokens SET is_used = true, session_fingerprint = $1 WHERE id = $2`,
      [fingerprint, tokenRow.id]
    );

    res.json({
      message: 'Autentificare reușită.',
      fingerprint,
      teamId: team.id,
      category: team.category,
    });
  } catch (err) {
    console.error('Quiz login error:', err);
    res.status(500).json({ error: 'Eroare la autentificare.' });
  }
});

module.exports = router;
