import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { DatabaseSync } from 'node:sqlite';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

// Initialize SQLite database
const db = new DatabaseSync('./evaluations.db');
db.exec(`
  CREATE TABLE IF NOT EXISTS evaluations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    prompt TEXT NOT NULL,
    category TEXT NOT NULL,
    response_a TEXT NOT NULL,
    response_b TEXT NOT NULL,
    score_a INTEGER NOT NULL,
    score_b INTEGER NOT NULL,
    winner TEXT NOT NULL,
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

// Initialize Gemini client
const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
  : null;

// Route 1: Generate side-by-side responses via Gemini API
app.post('/api/generate', async (req, res) => {
  const { prompt } = req.body;
  if (!prompt) return res.status(400).json({ error: 'Prompt is required.' });

  if (!ai) {
    return res.json({
      response_a: `[Sample Model A - Concise]: ${prompt} can be solved cleanly by breaking the task into modular steps and validating edge cases.`,
      response_b: `[Sample Model B - Detailed]: To thoroughly address "${prompt}", start by defining the core inputs, handling asynchronous states properly, and verifying outputs against expected constraints.`
    });
  }

  try {
    const [resA, resB] = await Promise.all([
      ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: `Answer concisely in 3-4 sentences:\n\n${prompt}`
      }),
      ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: `Answer with a detailed, structured step-by-step explanation:\n\n${prompt}`
      })
    ]);

    res.json({
      response_a: resA.text,
      response_b: resB.text
    });
  } catch (err) {
    console.error('Gemini API error:', err.message);
    res.status(500).json({ error: 'Failed to generate AI responses. Check your GEMINI_API_KEY.' });
  }
});

// Route 2: GET all saved evaluations
app.get('/api/evaluations', (req, res) => {
  const rows = db.prepare('SELECT * FROM evaluations ORDER BY id DESC').all();
  res.json(rows);
});

// Route 3: POST a new scored evaluation
app.post('/api/evaluations', (req, res) => {
  const { prompt, category, response_a, response_b, score_a, score_b, winner, notes } = req.body;

  if (!prompt || !response_a || !response_b) {
    return res.status(400).json({ error: 'Prompt and both responses are required.' });
  }

  const stmt = db.prepare(`
    INSERT INTO evaluations (prompt, category, response_a, response_b, score_a, score_b, winner, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const info = stmt.run(
    prompt,
    category || 'Coding',
    response_a,
    response_b,
    Number(score_a) || 0,
    Number(score_b) || 0,
    winner || 'Tie',
    notes || ''
  );

  const saved = db.prepare('SELECT * FROM evaluations WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json(saved);
});

// Route 4: DELETE an evaluation
app.delete('/api/evaluations/:id', (req, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM evaluations WHERE id = ?').run(id);
  res.json({ deletedId: id });
});

app.get('/', (req, res) => {
  res.send('PromptEval Hub API is running on port 5000.');
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
