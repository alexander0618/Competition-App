const express = require('express');
const router = express.Router();
const { pool } = require('../db');
const { ROMANIAN_NAME_REGEX, generateUniqueToken, getSettings, isWithinWindow } = require('../helpers');

router.post('/api/register', async (req, res) => {
  try {
    const settings = await getSettings(pool);
    if (!isWithinWindow(settings, 'registration_start', 'registration_end')) {
      return res.status(403).json({ error: 'Înregistrarea nu este disponibilă în acest moment.' });
    }

    let { name, category, club_name, member1_name, member2_name, member3_name, phone_number } = req.body;
    name = name?.trim();
    category = category?.trim();
    club_name = club_name?.trim();
    member1_name = member1_name?.trim();
    member2_name = member2_name?.trim();
    member3_name = member3_name?.trim();
    phone_number = phone_number?.trim();

    if (!name || !category || !member1_name || !member2_name || !member3_name) {
      return res.status(400).json({ error: 'Toate câmpurile obligatorii trebuie completate.' });
    }

    if (!ROMANIAN_NAME_REGEX.test(member1_name) || !ROMANIAN_NAME_REGEX.test(member2_name) || !ROMANIAN_NAME_REGEX.test(member3_name)) {
      return res.status(400).json({ error: 'Numele membrilor pot conține doar litere românești, spații și cratime.' });
    }

    const validCategories = ['Junior', 'Open', 'Family', 'Seniori', 'Veterani', 'Elite', 'Feminin'];
    if (!validCategories.includes(category)) {
      return res.status(400).json({ error: 'Categorie invalidă.' });
    }

    const nameRegex = /^[a-zA-Z0-9ăîâșțĂÎÂȘȚ\s\-_.]+$/;
    if (!nameRegex.test(name)) {
      return res.status(400).json({ error: 'Numele echipei conține caractere invalide.' });
    }

    if (phone_number && !/^\+?[0-9]+$/.test(phone_number)) {
      return res.status(400).json({ error: 'Numărul de telefon este invalid.' });
    }

    const existing = await pool.query(
      `SELECT id FROM teams WHERE LOWER(TRANSLATE(name, 'șşȘŞțţȚŢăĂîÎâÂ', 'ssSSttTTaAiIaA')) = LOWER(TRANSLATE($1, 'șşȘŞțţȚŢăĂîÎâÂ', 'ssSSttTTaAiIaA'))`,
      [name]
    );
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'O echipă cu acest nume există deja.' });
    }

    const teamResult = await pool.query(
      `INSERT INTO teams (name, category, club_name, member1_name, member2_name, member3_name, phone_number)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
      [name, category, club_name || null, member1_name, member2_name, member3_name, phone_number || null]
    );

    const tokenString = await generateUniqueToken(pool);
    await pool.query(
      `INSERT INTO tokens (token_string, role, team_id) VALUES ($1, 'participant', $2)`,
      [tokenString, teamResult.rows[0].id]
    );

    res.status(201).json({ message: 'Echipa a fost înregistrată cu succes!' });
  } catch (err) {
    console.error('Registration error:', err);
    res.status(500).json({ error: 'Eroare la înregistrare.' });
  }
});

module.exports = router;
