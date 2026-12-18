import { useState, useEffect } from 'react';
import './App.css';

const API_BASE = 'http://localhost:5000/api';

const INITIAL_SCORES = { accuracy: 4, instruction: 4, tone: 4, completeness: 4 };

export default function App() {
  const [evaluations, setEvaluations] = useState([]);
  const [search, setSearch] = useState('');
  const [loadingAI, setLoadingAI] = useState(false);

  const [prompt, setPrompt] = useState('');
  const [category, setCategory] = useState('Coding');
  const [responseA, setResponseA] = useState('');
  const [responseB, setResponseB] = useState('');
  const [scoresA, setScoresA] = useState(INITIAL_SCORES);
  const [scoresB, setScoresB] = useState(INITIAL_SCORES);
  const [winner, setWinner] = useState('Response A');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    fetch(`${API_BASE}/evaluations`)
      .then((res) => res.json())
      .then((data) => setEvaluations(data))
      .catch((err) => console.error(err));
  }, []);

  const totalA = Object.values(scoresA).reduce((sum, val) => sum + Number(val), 0);
  const totalB = Object.values(scoresB).reduce((sum, val) => sum + Number(val), 0);

  const handleGenerateAI = async () => {
    if (!prompt.trim()) return alert('Please enter a prompt first!');
    setLoadingAI(true);
    try {
      const res = await fetch(`${API_BASE}/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt })
      });
      const data = await res.json();
      if (res.ok) {
        setResponseA(data.response_a);
        setResponseB(data.response_b);
      } else {
        alert(data.error || 'Generation failed');
      }
    } finally {
      setLoadingAI(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const res = await fetch(`${API_BASE}/evaluations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt,
        category,
        response_a: responseA,
        response_b: responseB,
        score_a: totalA,
        score_b: totalB,
        winner,
        notes
      })
    });

    if (res.ok) {
      const saved = await res.json();
      setEvaluations((prev) => [saved, ...prev]);
      setPrompt('');
      setResponseA('');
      setResponseB('');
      setScoresA(INITIAL_SCORES);
      setScoresB(INITIAL_SCORES);
      setNotes('');
    }
  };

  const handleDelete = async (id) => {
    await fetch(`${API_BASE}/evaluations/${id}`, { method: 'DELETE' });
    setEvaluations((prev) => prev.filter((item) => item.id !== id));
  };

  const handleExportJSON = () => {
    const blob = new Blob([JSON.stringify(evaluations, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'prompt-eval-dataset.json';
    a.click();
  };

  const filtered = evaluations.filter(
    (item) =>
      item.prompt.toLowerCase().includes(search.toLowerCase()) ||
      item.category.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="container">
      <header className="header">
        <div>
          <h1>PromptEval Hub</h1>
          <p>AI Response Generator & 4-Criterion Rubric Evaluator</p>
        </div>
        <button className="btn-secondary" onClick={handleExportJSON} disabled={!evaluations.length}>
          Export JSON ({evaluations.length})
        </button>
      </header>

      <form className="card" onSubmit={handleSave}>
        <h2>1. Prompt & AI Generation</h2>
        <div className="row">
          <input
            type="text"
            placeholder="Enter prompt (e.g., Explain REST APIs vs GraphQL)"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            required
          />
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="Coding">Coding</option>
            <option value="Reasoning">Reasoning</option>
            <option value="Translation">Translation</option>
            <option value="Summarization">Summarization</option>
          </select>
          <button type="button" className="btn-ai" onClick={handleGenerateAI} disabled={loadingAI}>
            {loadingAI ? 'Generating...' : 'Generate via Gemini'}
          </button>
        </div>

        <div className="grid-2">
          <div className="panel">
            <h3>Response A (Total: {totalA}/20)</h3>
            <textarea
              rows="5"
              placeholder="Generated or pasted Response A..."
              value={responseA}
              onChange={(e) => setResponseA(e.target.value)}
              required
            />
            {['accuracy', 'instruction', 'tone', 'completeness'].map((metric) => (
              <label key={metric} className="slider-row">
                <span>{metric.toUpperCase()}: {scoresA[metric]}/5</span>
                <input
                  type="range"
                  min="1"
                  max="5"
                  value={scoresA[metric]}
                  onChange={(e) => setScoresA({ ...scoresA, [metric]: e.target.value })}
                />
              </label>
            ))}
          </div>

          <div className="panel">
            <h3>Response B (Total: {totalB}/20)</h3>
            <textarea
              rows="5"
              placeholder="Generated or pasted Response B..."
              value={responseB}
              onChange={(e) => setResponseB(e.target.value)}
              required
            />
            {['accuracy', 'instruction', 'tone', 'completeness'].map((metric) => (
              <label key={metric} className="slider-row">
                <span>{metric.toUpperCase()}: {scoresB[metric]}/5</span>
                <input
                  type="range"
                  min="1"
                  max="5"
                  value={scoresB[metric]}
                  onChange={(e) => setScoresB({ ...scoresB, [metric]: e.target.value })}
                />
              </label>
            ))}
          </div>
        </div>

        <div className="row">
          <select value={winner} onChange={(e) => setWinner(e.target.value)}>
            <option value="Response A">Winner: Response A</option>
            <option value="Response B">Winner: Response B</option>
            <option value="Tie">Winner: Tie</option>
          </select>
          <input
            type="text"
            placeholder="Rubric justification notes..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
          <button type="submit" className="btn-primary">Save Evaluation</button>
        </div>
      </form>

      <section>
        <div className="history-header">
          <h2>Saved Evaluations ({filtered.length})</h2>
          <input
            type="text"
            placeholder="Search prompt or category..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {filtered.map((item) => (
          <div key={item.id} className="card">
            <div className="card-top">
              <span className="badge">{item.category}</span>
              <span className="winner-tag">{item.winner}</span>
              <button className="btn-delete" onClick={() => handleDelete(item.id)}>Delete</button>
            </div>
            <h3>{item.prompt}</h3>
            <div className="grid-2">
              <div className="panel">
                <strong>Model A ({item.score_a}/20)</strong>
                <p>{item.response_a}</p>
              </div>
              <div className="panel">
                <strong>Model B ({item.score_b}/20)</strong>
                <p>{item.response_b}</p>
              </div>
            </div>
            {item.notes && <p className="notes"><strong>Notes:</strong> {item.notes}</p>}
          </div>
        ))}
      </section>
    </div>
  );
}
