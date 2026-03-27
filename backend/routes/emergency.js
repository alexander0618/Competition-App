const express = require('express');
const router = express.Router();
const { pool } = require('../db');
const { adminOnly } = require('../middleware');
const { generateUniqueToken } = require('../helpers');

router.post('/api/admin/emergency/unlock-device', adminOnly, async (req, res) => {
  try {
    const { tokenId } = req.body;
    await pool.query(
      'UPDATE tokens SET is_used = false, session_fingerprint = NULL WHERE id = $1',
      [tokenId]
    );
    res.json({ message: 'Dispozitiv deblocat.' });
  } catch (err) {
    res.status(500).json({ error: 'Eroare.' });
  }
});

router.post('/api/admin/emergency/regenerate-token', adminOnly, async (req, res) => {
  try {
    const { tokenId } = req.body;
    const newToken = await generateUniqueToken(pool);
    await pool.query(
      'UPDATE tokens SET token_string = $1, is_used = false, session_fingerprint = NULL WHERE id = $2',
      [newToken, tokenId]
    );
    res.json({ message: 'Token regenerat.', newToken });
  } catch (err) {
    res.status(500).json({ error: 'Eroare.' });
  }
});

router.post('/api/admin/emergency/reset-score', adminOnly, async (req, res) => {
  try {
    const { teamId } = req.body;
    await pool.query('DELETE FROM results WHERE team_id = $1', [teamId]);
    await pool.query(
      `UPDATE tokens SET is_used = false, session_fingerprint = NULL WHERE team_id = $1 AND role = 'participant'`,
      [teamId]
    );
    res.json({ message: 'Scor resetat și token deblocat.' });
  } catch (err) {
    res.status(500).json({ error: 'Eroare.' });
  }
});

router.post('/api/admin/emergency/regenerate-all-tokens', adminOnly, async (req, res) => {
  try {
    const { confirmation } = req.body;
    if (confirmation !== 'Yes') {
      return res.status(400).json({ error: 'Tastați "Yes" pentru confirmare.' });
    }

    const tokens = await pool.query('SELECT id FROM tokens');
    for (const t of tokens.rows) {
      const newToken = await generateUniqueToken(pool);
      await pool.query(
        'UPDATE tokens SET token_string = $1, is_used = false, session_fingerprint = NULL WHERE id = $2',
        [newToken, t.id]
      );
    }
    res.json({ message: 'Toți tokenii au fost regenerați.' });
  } catch (err) {
    res.status(500).json({ error: 'Eroare.' });
  }
});

router.post('/api/admin/emergency/reset-all-scores', adminOnly, async (req, res) => {
  try {
    const { confirmation } = req.body;
    if (confirmation !== 'Yes') {
      return res.status(400).json({ error: 'Tastați "Yes" pentru confirmare.' });
    }

    await pool.query('DELETE FROM results');
    await pool.query(
      `UPDATE tokens SET is_used = false, session_fingerprint = NULL WHERE role = 'participant'`
    );
    res.json({ message: 'Toate scorurile au fost resetate.' });
  } catch (err) {
    res.status(500).json({ error: 'Eroare.' });
  }
});

module.exports = router;
