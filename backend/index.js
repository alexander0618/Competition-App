const express = require('express');
const cors = require('cors');
const path = require('path');
const { pool, initializeDatabase } = require('./db');

const app = express();
const PORT = 3001;

// Global middleware
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Mount route modules
app.use(require('./routes/public'));
app.use(require('./routes/registration'));
app.use(require('./routes/auth'));
app.use(require('./routes/quiz'));
app.use(require('./routes/staff'));
app.use(require('./routes/admin'));
app.use(require('./routes/emergency'));

// Start server
async function start() {
  try {
    await initializeDatabase();
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`🏔️  Ștafeta Munților backend running on http://0.0.0.0:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();
