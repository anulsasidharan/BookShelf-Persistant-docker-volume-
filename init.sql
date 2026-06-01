-- BookShelf Demo — Initial Schema & Seed Data
-- This runs automatically when the container first starts

CREATE TABLE IF NOT EXISTS books (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    author VARCHAR(255) NOT NULL,
    genre VARCHAR(100) DEFAULT 'General',
    added_at TIMESTAMP DEFAULT NOW()
);

-- Seed with sample books so there's immediate data to demo
INSERT INTO books (title, author, genre) VALUES
  ('The Pragmatic Programmer', 'Andrew Hunt', 'Technology'),
  ('Docker Deep Dive', 'Nigel Poulton', 'DevOps'),
  ('Clean Code', 'Robert C. Martin', 'Technology')
ON CONFLICT DO NOTHING;
