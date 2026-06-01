const express = require('express');
const { Pool } = require('pg');
const path = require('path');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const pool = new Pool({
  host: process.env.DB_HOST || 'postgres',
  port: 5432,
  database: process.env.DB_NAME || 'booksdb',
  user: process.env.DB_USER || 'admin',
  password: process.env.DB_PASSWORD || 'secret123',
});

// Wait for DB then create table
async function initDB() {
  let retries = 10;
  while (retries > 0) {
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS books (
          id SERIAL PRIMARY KEY,
          title VARCHAR(255) NOT NULL,
          author VARCHAR(255) NOT NULL,
          genre VARCHAR(100),
          added_at TIMESTAMP DEFAULT NOW()
        )
      `);
      console.log('✅ Database connected and table ready');
      return;
    } catch (err) {
      retries--;
      console.log(`⏳ Waiting for DB... (${retries} retries left)`);
      await new Promise(r => setTimeout(r, 3000));
    }
  }
  throw new Error('❌ Could not connect to database');
}

// GET all books
app.get('/api/books', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM books ORDER BY added_at DESC');
    res.json({ books: result.rows, count: result.rowCount });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST add book
app.post('/api/books', async (req, res) => {
  const { title, author, genre } = req.body;
  if (!title || !author) return res.status(400).json({ error: 'Title and author required' });
  try {
    const result = await pool.query(
      'INSERT INTO books (title, author, genre) VALUES ($1, $2, $3) RETURNING *',
      [title, author, genre || 'General']
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE a book
app.delete('/api/books/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM books WHERE id = $1', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Health + volume status
app.get('/api/status', async (req, res) => {
  try {
    const result = await pool.query('SELECT COUNT(*) FROM books');
    res.json({
      status: 'ok',
      bookCount: parseInt(result.rows[0].count),
      volumeMode: process.env.VOLUME_MODE || 'unknown',
      timestamp: new Date().toISOString(),
      dbHost: process.env.DB_HOST || 'postgres'
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

initDB().then(() => {
  app.listen(3000, () => console.log('🚀 BookShelf running on port 3000'));
}).catch(console.error);
