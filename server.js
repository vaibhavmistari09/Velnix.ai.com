const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config();

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Health check route
app.get('/', (req, res) => {
  res.send('Velnix AI Backend is running ✅');
});

// Anthropic API proxy route
app.post('/api/generate', async (req, res) => {
  const { emailText, tone } = req.body;

  if (!emailText || !tone) {
    return res.status(400).json({ error: 'emailText aur tone dono zaroori hain' });
  }

  const system = `You are SubjectAI, an expert email marketing copywriter. Generate exactly 5 email subject lines.
Tone requested: ${tone}
- professional: formal, clear, business-appropriate
- catchy: creative, memorable, wordplay
- urgent: FOMO, time-sensitive language
- friendly: warm, conversational
- curious: open loops, mystery, intrigue

Respond ONLY with valid JSON — no markdown, no backticks:
{"subjects":[{"line":"...","why":"..."},{"line":"...","why":"..."},{"line":"...","why":"..."},{"line":"...","why":"..."},{"line":"...","why":"..."}]}`;

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1000,
        system,
        messages: [{ role: 'user', content: `Email: ${emailText}` }]
      })
    });

    const data = await response.json();
    const raw = (data.content?.[0]?.text || '').replace(/```json|```/g, '').trim();

    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return res.status(500).json({ error: 'AI response parse nahi hua' });
    }

    if (parsed?.subjects?.length) {
      res.json({ subjects: parsed.subjects });
    } else {
      res.status(500).json({ error: 'Unexpected AI response' });
    }

  } catch (err) {
    console.error('API Error:', err);
    res.status(500).json({ error: 'Server error. Try again.' });
  }
});

app.listen(PORT, () => {
  console.log(`✅ Backend running at http://localhost:${PORT}`);
});