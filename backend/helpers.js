const crypto = require('crypto');

const ROMANIAN_NAME_REGEX = /^[a-zA-ZăîâșțĂÎÂȘȚ\s\-]+$/;

function generateToken(length = 6) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let token = '';
  for (let i = 0; i < length; i++) {
    token += chars.charAt(crypto.randomInt(chars.length));
  }
  return token;
}

async function generateUniqueToken(pool) {
  let token;
  let exists = true;
  while (exists) {
    token = generateToken();
    const result = await pool.query('SELECT id FROM tokens WHERE token_string = $1', [token]);
    exists = result.rows.length > 0;
  }
  return token;
}

async function getSettings(pool) {
  const result = await pool.query('SELECT * FROM settings ORDER BY id LIMIT 1');
  return result.rows[0] || null;
}

function isWithinWindow(settings, startField, endField) {
  if (!settings) return false;
  const now = new Date();
  const start = new Date(settings[startField]);
  const end = new Date(settings[endField]);
  return now >= start && now <= end;
}

module.exports = {
  ROMANIAN_NAME_REGEX,
  generateToken,
  generateUniqueToken,
  getSettings,
  isWithinWindow,
};
