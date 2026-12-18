# PromptEval Hub
Full-stack AI Response Generator & 4-Criterion Rubric Evaluator built with React, Node.js, Express, SQLite, and the Gemini API.

## Features
- Side-by-side LLM response generation via Gemini API (`gemini-2.5-flash`) with offline fallback mode
- 4-criterion rubric scoring (Accuracy, Instruction Following, Tone, Completeness)
- Persistent SQLite database storage via RESTful API (`GET`, `POST`, `DELETE`)
- Real-time prompt/category search and JSON dataset export

## Local Setup
1. `cd server && npm install` -> add `GEMINI_API_KEY` in `server/.env` -> `npm start`
2. `cd client && npm install` -> `npm run dev`
