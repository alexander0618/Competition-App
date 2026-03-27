const express = require('express');
const router = express.Router();
const { pool } = require('../db');
const { adminOnly, upload } = require('../middleware');
const { generateUniqueToken, getSettings } = require('../helpers');

// --- Settings ---
router.get('/api/admin/settings', adminOnly, async (req, res) => {
  try {
    const settings = await getSettings(pool);
    res.json(settings || {});
  } catch (err) {
    res.status(500).json({ error: 'Eroare la setări.' });
  }
});

router.put('/api/admin/settings', adminOnly, async (req, res) => {
  try {
    const { registration_start, registration_end, quiz_start, quiz_end } = req.body;
    await pool.query(
      `UPDATE settings SET registration_start = $1, registration_end = $2, quiz_start = $3, quiz_end = $4 WHERE id = (SELECT id FROM settings ORDER BY id LIMIT 1)`,
      [registration_start, registration_end, quiz_start, quiz_end]
    );
    res.json({ message: 'Setări actualizate.' });
  } catch (err) {
    res.status(500).json({ error: 'Eroare la salvarea setărilor.' });
  }
});

// --- Teams ---
router.get('/api/admin/teams', adminOnly, async (req, res) => {
  try {
    const { category, search } = req.query;
    let query = `SELECT t.*, 
              tk.token_string, tk.is_used, tk.session_fingerprint,
              r.score, r.time_taken_ms
       FROM teams t
       LEFT JOIN tokens tk ON tk.team_id = t.id AND tk.role = 'participant'
       LEFT JOIN results r ON r.team_id = t.id
       WHERE 1=1`;
    const params = [];
    let idx = 1;
    if (category) {
      query += ` AND t.category ILIKE $${idx++}`;
      params.push(category);
    }
    if (search) {
      query += ` AND LOWER(TRANSLATE(t.name, 'șşȘŞțţȚŢăĂîÎâÂ', 'ssSSttTTaAiIaA')) LIKE LOWER(TRANSLATE($${idx++}, 'șşȘŞțţȚŢăĂîÎâÂ', 'ssSSttTTaAiIaA'))`;
      params.push(`%${search}%`);
    }
    query += ` ORDER BY t.id`;
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Eroare la echipe.' });
  }
});

router.delete('/api/admin/teams/:id', adminOnly, async (req, res) => {
  try {
    const result = await pool.query('DELETE FROM teams WHERE id = $1 RETURNING id', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Echipa nu a fost găsită.' });
    }
    res.json({ message: 'Echipa a fost ștearsă.' });
  } catch (err) {
    res.status(500).json({ error: 'Eroare la ștergerea echipei.' });
  }
});

router.put('/api/admin/teams/:id', adminOnly, async (req, res) => {
  try {
    const { name, category, club_name, member1_name, member2_name, member3_name } = req.body;
    const teamId = req.params.id;

    await pool.query(
      `UPDATE teams SET name = $1, category = $2, club_name = $3, member1_name = $4, member2_name = $5, member3_name = $6 WHERE id = $7`,
      [name, category, club_name || null, member1_name, member2_name, member3_name, teamId]
    );

    res.json({ message: 'Echipă actualizată.' });
  } catch (err) {
    res.status(500).json({ error: 'Eroare la actualizarea rezultatelor.' });
  }
});

// --- Tokens ---
router.get('/api/admin/tokens', adminOnly, async (req, res) => {
  try {
    const { role, category, search, status } = req.query;
    let query = `
      SELECT tk.*, t.name as team_name, t.category as team_category 
      FROM tokens tk 
      LEFT JOIN teams t ON t.id = tk.team_id
      WHERE 1=1
    `;
    const params = [];
    let idx = 1;

    if (role) {
      query += ` AND tk.role = $${idx++}`;
      params.push(role);
    }
    if (category) {
      query += ` AND t.category ILIKE $${idx++}`;
      params.push(category);
    }
    if (search) {
      query += ` AND (LOWER(tk.token_string) LIKE LOWER($${idx}) OR LOWER(COALESCE(t.name,'')) LIKE LOWER($${idx}) OR LOWER(COALESCE(tk.staff_name,'')) LIKE LOWER($${idx}))`;
      params.push(`%${search}%`);
      idx++;
    }
    if (status === 'active') {
      query += ` AND tk.is_used = true`;
    } else if (status === 'disabled') {
      query += ` AND tk.is_used = false`;
    }
    query += ' ORDER BY tk.id';
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Eroare la tokeni.' });
  }
});

router.post('/api/admin/tokens/generate-staff', adminOnly, async (req, res) => {
  try {
    const { count } = req.body;
    const num = parseInt(count) || 1;
    const tokens = [];
    for (let i = 0; i < num; i++) {
      const tokenString = await generateUniqueToken(pool);
      await pool.query(
        `INSERT INTO tokens (token_string, role) VALUES ($1, 'staff')`,
        [tokenString]
      );
      tokens.push(tokenString);
    }
    res.json({ message: `${num} tokeni staff generați.`, tokens });
  } catch (err) {
    res.status(500).json({ error: 'Eroare la generarea tokenilor.' });
  }
});

router.delete('/api/admin/tokens/:id', adminOnly, async (req, res) => {
  try {
    await pool.query('DELETE FROM tokens WHERE id = $1', [req.params.id]);
    res.json({ message: 'Token șters.' });
  } catch (err) {
    res.status(500).json({ error: 'Eroare la ștergerea tokenului.' });
  }
});

router.post('/api/admin/tokens/:id/toggle', adminOnly, async (req, res) => {
  try {
    const result = await pool.query('SELECT id, is_used, role FROM tokens WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Token negăsit.' });
    }
    const token = result.rows[0];
    const newStatus = !token.is_used;
    await pool.query('UPDATE tokens SET is_used = $1 WHERE id = $2', [newStatus, token.id]);
    res.json({ message: newStatus ? 'Token activat.' : 'Token dezactivat.', is_used: newStatus });
  } catch (err) {
    res.status(500).json({ error: 'Eroare la schimbarea statusului.' });
  }
});

router.put('/api/admin/tokens/:id/staff-name', adminOnly, async (req, res) => {
  try {
    const { staff_name } = req.body;
    if (!staff_name || !staff_name.trim()) {
      return res.status(400).json({ error: 'Numele este obligatoriu.' });
    }
    const result = await pool.query(
      'UPDATE tokens SET staff_name = $1 WHERE id = $2 AND role = $3 RETURNING *',
      [staff_name.trim(), req.params.id, 'staff']
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Token staff negăsit.' });
    }
    res.json({ message: 'Nume staff actualizat.', token: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Eroare la actualizarea numelui.' });
  }
});

// --- Questions CRUD ---
router.get('/api/admin/questions', adminOnly, async (req, res) => {
  try {
    const { category } = req.query;
    let query = 'SELECT * FROM questions';
    const params = [];
    if (category) {
      query += ' WHERE category ILIKE $1';
      params.push(category);
    }
    query += ' ORDER BY id';
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Eroare la întrebări.' });
  }
});

router.post('/api/admin/questions', adminOnly, upload.fields([
  { name: 'question_image', maxCount: 1 },
  { name: 'answer_a_image', maxCount: 1 },
  { name: 'answer_b_image', maxCount: 1 },
  { name: 'answer_c_image', maxCount: 1 },
]), async (req, res) => {
  try {
    const { category, question_text, answer_a, answer_b, answer_c, correct_answer } = req.body;
    if (!category || !question_text || !answer_a || !answer_b || !answer_c || !correct_answer) {
      return res.status(400).json({ error: 'Toate câmpurile sunt obligatorii.' });
    }

    const files = req.files || {};
    const questionImageUrl = files.question_image ? `/uploads/${files.question_image[0].filename}` : null;
    const answerAImageUrl = files.answer_a_image ? `/uploads/${files.answer_a_image[0].filename}` : null;
    const answerBImageUrl = files.answer_b_image ? `/uploads/${files.answer_b_image[0].filename}` : null;
    const answerCImageUrl = files.answer_c_image ? `/uploads/${files.answer_c_image[0].filename}` : null;

    const result = await pool.query(
      `INSERT INTO questions (category, question_text, question_image_url, answer_a, answer_a_image_url, answer_b, answer_b_image_url, answer_c, answer_c_image_url, correct_answer)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING *`,
      [category, question_text, questionImageUrl, answer_a, answerAImageUrl, answer_b, answerBImageUrl, answer_c, answerCImageUrl, correct_answer.toUpperCase()]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('Add question error:', err);
    res.status(500).json({ error: 'Eroare la adăugarea întrebării.' });
  }
});

router.put('/api/admin/questions/:id', adminOnly, upload.fields([
  { name: 'question_image', maxCount: 1 },
  { name: 'answer_a_image', maxCount: 1 },
  { name: 'answer_b_image', maxCount: 1 },
  { name: 'answer_c_image', maxCount: 1 },
]), async (req, res) => {
  try {
    const { category, question_text, answer_a, answer_b, answer_c, correct_answer,
            remove_question_image, remove_answer_a_image, remove_answer_b_image, remove_answer_c_image } = req.body;
    const files = req.files || {};

    const updates = [];
    const values = [];
    let idx = 1;

    if (category) { updates.push(`category = $${idx++}`); values.push(category); }
    if (question_text) { updates.push(`question_text = $${idx++}`); values.push(question_text); }
    if (answer_a) { updates.push(`answer_a = $${idx++}`); values.push(answer_a); }
    if (answer_b) { updates.push(`answer_b = $${idx++}`); values.push(answer_b); }
    if (answer_c) { updates.push(`answer_c = $${idx++}`); values.push(answer_c); }
    if (correct_answer) { updates.push(`correct_answer = $${idx++}`); values.push(correct_answer.toUpperCase()); }

    if (files.question_image) { updates.push(`question_image_url = $${idx++}`); values.push(`/uploads/${files.question_image[0].filename}`); }
    if (files.answer_a_image) { updates.push(`answer_a_image_url = $${idx++}`); values.push(`/uploads/${files.answer_a_image[0].filename}`); }
    if (files.answer_b_image) { updates.push(`answer_b_image_url = $${idx++}`); values.push(`/uploads/${files.answer_b_image[0].filename}`); }
    if (files.answer_c_image) { updates.push(`answer_c_image_url = $${idx++}`); values.push(`/uploads/${files.answer_c_image[0].filename}`); }

    if (remove_question_image === 'true' && !files.question_image) { updates.push(`question_image_url = NULL`); }
    if (remove_answer_a_image === 'true' && !files.answer_a_image) { updates.push(`answer_a_image_url = NULL`); }
    if (remove_answer_b_image === 'true' && !files.answer_b_image) { updates.push(`answer_b_image_url = NULL`); }
    if (remove_answer_c_image === 'true' && !files.answer_c_image) { updates.push(`answer_c_image_url = NULL`); }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'Nimic de actualizat.' });
    }

    values.push(req.params.id);
    const result = await pool.query(
      `UPDATE questions SET ${updates.join(', ')} WHERE id = $${idx} RETURNING *`,
      values
    );
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Update question error:', err);
    res.status(500).json({ error: 'Eroare la actualizarea întrebării.' });
  }
});

router.delete('/api/admin/questions/:id', adminOnly, async (req, res) => {
  try {
    await pool.query('DELETE FROM questions WHERE id = $1', [req.params.id]);
    res.json({ message: 'Întrebare ștearsă.' });
  } catch (err) {
    res.status(500).json({ error: 'Eroare la ștergerea întrebării.' });
  }
});

// --- Team Answers ---
router.get('/api/admin/teams/:id/answers', adminOnly, async (req, res) => {
  try {
    const teamId = req.params.id;
    const teamResult = await pool.query('SELECT id, name, category FROM teams WHERE id = $1', [teamId]);
    if (teamResult.rows.length === 0) {
      return res.status(404).json({ error: 'Echipa nu a fost găsită.' });
    }
    const team = teamResult.rows[0];

    const result = await pool.query(
      `SELECT q.id, q.question_text, q.question_image_url,
              q.answer_a, q.answer_a_image_url,
              q.answer_b, q.answer_b_image_url,
              q.answer_c, q.answer_c_image_url,
              q.correct_answer,
              ta.selected_answer
       FROM questions q
       LEFT JOIN team_answers ta ON ta.question_id = q.id AND ta.team_id = $1
       WHERE q.category ILIKE $2
       ORDER BY q.id`,
      [teamId, team.category]
    );

    const answers = result.rows.map(row => ({
      ...row,
      is_correct: row.selected_answer && row.selected_answer === row.correct_answer,
    }));

    res.json({ team, answers });
  } catch (err) {
    console.error('Admin team answers error:', err);
    res.status(500).json({ error: 'Eroare la încărcarea răspunsurilor.' });
  }
});

// --- Notifications ---
router.get('/api/admin/notifications', adminOnly, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT COUNT(*) FROM token_reset_requests WHERE status = 'pending'`
    );
    res.json({ pending_count: parseInt(result.rows[0].count) });
  } catch (err) {
    res.status(500).json({ error: 'Eroare la notificări.' });
  }
});

// --- Reset Requests ---
router.get('/api/admin/requests', adminOnly, async (req, res) => {
  try {
    const { status } = req.query;
    let query = `
      SELECT trr.*, tk.token_string, tk.role as token_role,
             t.name as team_name, t.category as team_category,
             tk.staff_name
      FROM token_reset_requests trr
      JOIN tokens tk ON tk.id = trr.token_id
      LEFT JOIN teams t ON t.id = tk.team_id
      WHERE 1=1
    `;
    const params = [];
    let idx = 1;
    if (status) {
      query += ` AND trr.status = $${idx++}`;
      params.push(status);
    }
    query += ' ORDER BY trr.created_at DESC';
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Eroare la cereri.' });
  }
});

router.post('/api/admin/requests/:id/resolve', adminOnly, async (req, res) => {
  try {
    const { action } = req.body;
    const requestId = req.params.id;

    const reqResult = await pool.query(
      'SELECT * FROM token_reset_requests WHERE id = $1', [requestId]
    );
    if (reqResult.rows.length === 0) {
      return res.status(404).json({ error: 'Cererea nu a fost găsită.' });
    }

    const request = reqResult.rows[0];
    if (request.status !== 'pending') {
      return res.status(400).json({ error: 'Cererea a fost deja rezolvată.' });
    }

    if (action === 'approve') {
      await pool.query(
        'UPDATE tokens SET is_used = false, session_fingerprint = NULL WHERE id = $1',
        [request.token_id]
      );
      await pool.query(
        `UPDATE token_reset_requests SET status = 'approved', resolved_at = NOW() WHERE id = $1`,
        [requestId]
      );
      res.json({ message: 'Cererea a fost aprobată și tokenul a fost resetat.' });
    } else {
      await pool.query(
        `UPDATE token_reset_requests SET status = 'rejected', resolved_at = NOW() WHERE id = $1`,
        [requestId]
      );
      res.json({ message: 'Cererea a fost respinsă.' });
    }
  } catch (err) {
    res.status(500).json({ error: 'Eroare la rezolvarea cererii.' });
  }
});

module.exports = router;
