const express = require('express');
const router = express.Router();
const { pool } = require('../db');

// Staff: search teams for token handout
router.get('/api/staff/teams', async (req, res) => {
  try {
    const { fingerprint } = req.query;
    if (!fingerprint) {
      return res.status(401).json({ error: 'Fingerprint lipsă.' });
    }

    const staffCheck = await pool.query(
      `SELECT id FROM tokens WHERE session_fingerprint = $1 AND role = 'staff'`,
      [fingerprint]
    );
    if (staffCheck.rows.length === 0) {
      return res.status(403).json({ error: 'Sesiune invalidă.' });
    }

    const { search, category } = req.query;
    let queryStr = `SELECT t.id, t.name, t.category, tk.token_string
         FROM teams t
         LEFT JOIN tokens tk ON tk.team_id = t.id AND tk.role = 'participant'
         WHERE 1=1`;
    const queryArgs = [];
    let idx = 1;

    if (search) {
      queryStr += ` AND LOWER(TRANSLATE(t.name, 'șşȘŞțţȚŢăĂîÎâÂ', 'ssSSttTTaAiIaA')) LIKE LOWER(TRANSLATE($${idx++}, 'șşȘŞțţȚŢăĂîÎâÂ', 'ssSSttTTaAiIaA'))`;
      queryArgs.push(`%${search}%`);
    }
    if (category) {
      queryStr += ` AND t.category ILIKE $${idx++}`;
      queryArgs.push(category);
    }
    queryStr += ` ORDER BY t.name`;

    const teams = await pool.query(queryStr, queryArgs);
    res.json(teams.rows);
  } catch (err) {
    console.error('Staff teams error:', err);
    res.status(500).json({ error: 'Eroare la căutarea echipelor.' });
  }
});

// Staff: Request token reset
router.post('/api/staff/request-reset', async (req, res) => {
  try {
    const { fingerprint, tokenId, reason } = req.body;
    if (!fingerprint || !tokenId) {
      return res.status(400).json({ error: 'Date incomplete.' });
    }

    const staffCheck = await pool.query(
      `SELECT id, staff_name FROM tokens WHERE session_fingerprint = $1 AND role = 'staff'`,
      [fingerprint]
    );
    if (staffCheck.rows.length === 0) {
      return res.status(403).json({ error: 'Sesiune invalidă.' });
    }

    const tokenCheck = await pool.query('SELECT id FROM tokens WHERE id = $1', [tokenId]);
    if (tokenCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Tokenul nu a fost găsit.' });
    }

    const existing = await pool.query(
      `SELECT id FROM token_reset_requests WHERE token_id = $1 AND status = 'pending'`,
      [tokenId]
    );
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'Există deja o cerere în așteptare pentru acest token.' });
    }

    await pool.query(
      `INSERT INTO token_reset_requests (token_id, requested_by, reason) VALUES ($1, $2, $3)`,
      [tokenId, staffCheck.rows[0].staff_name || 'Staff', reason || null]
    );

    res.status(201).json({ message: 'Cererea de resetare a fost trimisă.' });
  } catch (err) {
    console.error('Staff request reset error:', err);
    res.status(500).json({ error: 'Eroare la trimiterea cererii.' });
  }
});

// Staff: Get tokens list
router.get('/api/staff/tokens', async (req, res) => {
  try {
    const { fingerprint, status } = req.query;
    if (!fingerprint) {
      return res.status(401).json({ error: 'Fingerprint lipsă.' });
    }

    const staffCheck = await pool.query(
      `SELECT id FROM tokens WHERE session_fingerprint = $1 AND role = 'staff'`,
      [fingerprint]
    );
    if (staffCheck.rows.length === 0) {
      return res.status(403).json({ error: 'Sesiune invalidă.' });
    }

    let query = `
      SELECT tk.id, tk.token_string, tk.role, tk.is_used, tk.team_id,
             t.name as team_name, t.category as team_category,
             (SELECT COUNT(*) FROM token_reset_requests trr WHERE trr.token_id = tk.id AND trr.status = 'pending') as pending_request
      FROM tokens tk
      LEFT JOIN teams t ON t.id = tk.team_id
      WHERE tk.role = 'participant'
    `;
    const params = [];

    if (status === 'used') {
      query += ` AND tk.is_used = true`;
    } else if (status === 'active') {
      query += ` AND tk.is_used = false`;
    }
    query += ' ORDER BY tk.id';

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    console.error('Staff tokens error:', err);
    res.status(500).json({ error: 'Eroare la încărcarea tokenilor.' });
  }
});

// Staff: Get my own requests (for polling status changes)
router.get('/api/staff/my-requests', async (req, res) => {
  try {
    const { fingerprint } = req.query;
    if (!fingerprint) {
      return res.status(401).json({ error: 'Fingerprint lipsă.' });
    }

    const staffCheck = await pool.query(
      `SELECT id, staff_name FROM tokens WHERE session_fingerprint = $1 AND role = 'staff'`,
      [fingerprint]
    );
    if (staffCheck.rows.length === 0) {
      return res.status(403).json({ error: 'Sesiune invalidă.' });
    }

    const staffName = staffCheck.rows[0].staff_name;
    const result = await pool.query(
      `SELECT trr.id, trr.status, trr.reason, trr.created_at, trr.resolved_at,
              tk.token_string, t.name as team_name, t.category as team_category
       FROM token_reset_requests trr
       JOIN tokens tk ON tk.id = trr.token_id
       LEFT JOIN teams t ON t.id = tk.team_id
       WHERE trr.requested_by = $1
       ORDER BY trr.created_at DESC
       LIMIT 20`,
      [staffName]
    );

    res.json(result.rows);
  } catch (err) {
    console.error('Staff my-requests error:', err);
    res.status(500).json({ error: 'Eroare la încărcarea cererilor.' });
  }
});

module.exports = router;
