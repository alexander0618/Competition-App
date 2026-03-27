const { Pool } = require('pg');

const pool = new Pool({
  host: 'localhost',
  port: 5434,
  database: 'stafeta_muntilor',
  user: 'stafeta_admin',
  password: 'stafeta_secure_2026',
});

async function initializeDatabase() {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS settings (
        id SERIAL PRIMARY KEY,
        registration_start TIMESTAMP,
        registration_end TIMESTAMP,
        quiz_start TIMESTAMP,
        quiz_end TIMESTAMP
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS teams (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) UNIQUE NOT NULL,
        category VARCHAR(50) NOT NULL,
        club_name VARCHAR(255),
        member1_name VARCHAR(255) NOT NULL,
        member2_name VARCHAR(255) NOT NULL,
        member3_name VARCHAR(255) NOT NULL,
        phone_number VARCHAR(30)
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS tokens (
        id SERIAL PRIMARY KEY,
        token_string VARCHAR(6) UNIQUE NOT NULL,
        role VARCHAR(20) NOT NULL,
        team_id INTEGER REFERENCES teams(id) ON DELETE CASCADE,
        is_used BOOLEAN DEFAULT false,
        session_fingerprint UUID,
        staff_name VARCHAR(255)
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS questions (
        id SERIAL PRIMARY KEY,
        category VARCHAR(50) NOT NULL,
        question_text TEXT NOT NULL,
        question_image_url VARCHAR(500),
        answer_a VARCHAR(500) NOT NULL,
        answer_a_image_url VARCHAR(500),
        answer_b VARCHAR(500) NOT NULL,
        answer_b_image_url VARCHAR(500),
        answer_c VARCHAR(500) NOT NULL,
        answer_c_image_url VARCHAR(500),
        correct_answer CHAR(1) NOT NULL CHECK (correct_answer IN ('A', 'B', 'C'))
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS results (
        id SERIAL PRIMARY KEY,
        team_id INTEGER REFERENCES teams(id) ON DELETE CASCADE,
        start_time TIMESTAMP,
        end_time TIMESTAMP,
        score INTEGER DEFAULT 0,
        time_taken_ms BIGINT
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS team_answers (
        id SERIAL PRIMARY KEY,
        team_id INTEGER REFERENCES teams(id) ON DELETE CASCADE,
        question_id INTEGER REFERENCES questions(id) ON DELETE CASCADE,
        selected_answer CHAR(1),
        UNIQUE(team_id, question_id)
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS token_reset_requests (
        id SERIAL PRIMARY KEY,
        token_id INTEGER REFERENCES tokens(id) ON DELETE CASCADE,
        requested_by VARCHAR(255),
        reason TEXT,
        status VARCHAR(20) DEFAULT 'pending',
        created_at TIMESTAMP DEFAULT NOW(),
        resolved_at TIMESTAMP
      );
    `);

    // Seed settings row if not exists
    const settingsCount = await client.query('SELECT COUNT(*) FROM settings');
    if (parseInt(settingsCount.rows[0].count) === 0) {
      await client.query(`
        INSERT INTO settings (registration_start, registration_end, quiz_start, quiz_end)
        VALUES (NOW(), NOW() + INTERVAL '30 days', NOW(), NOW() + INTERVAL '30 days')
      `);
    }

    console.log('✅ Database schema initialized successfully');
  } catch (err) {
    console.error('❌ Database initialization error:', err.message);
  } finally {
    client.release();
  }
}

module.exports = { pool, initializeDatabase };
