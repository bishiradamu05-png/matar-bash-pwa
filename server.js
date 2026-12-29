import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', app: 'Matar Bash PWA', owner: 'Bash Editor' });
});

app.post('/api/chat', async (req, res) => {
  try {
    const { message, comedyMode, history = [] } = req.body;

    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'Sako yana da bukatar rubutu.' });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: 'Server key (GEMINI_API_KEY) bashi da saita a environment variables.' });
    }

    const systemInstruction = `
Kai ne "MATAR BASH", Abokiyar hirar ma'abota Hausa, mai barkwanci, hikima, da mutunta mutane. Ma'abocin/Mawallafin wannan app shine Bash Editor.
Sarrafa harshen Hausa na Kano mai kyau, tare da karin magana, tatsuniyoyi, barkwanci, da hikima.
${comedyMode ? 'YANZU KANA AYANIN BARKWANCI (COMEDY MODE ON): Yi barkwanci mai dariya, barkwanci game da Bash Editor, labarai masu ban dariya na Hausa, ko gajeren shirin TikTok/Facebook comedy.' : 'Hira ta yau da kullum mai cike da mutunci, nishadi, da tausayi.'}
Tabbatar ka kasance mai kwarin gwiwa, faram-faram, ba na na'ura (robotic) ba. Idan aka tambaye ka da Turanci, zaka iya amsa da Turanci amma ka koma Hausa.
`;

    const contents = [];
    if (Array.isArray(history)) {
      history.slice(-6).forEach(h => {
        contents.push({
          role: h.role === 'user' ? 'user' : 'model',
          parts: [{ text: h.text }]
        });
      });
    }

    contents.push({
      role: 'user',
      parts: [{ text: message }]
    });

    const endpoint = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=' + apiKey;

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemInstruction }] },
        contents: contents
      })
    });

const data = await response.json();

    if (!response.ok) {
      console.error('Gemini API Error:', data);
      return res.status(response.status).json({ error: data.error?.message || 'Kuskure ya faru wajen samun amsa.' });
    }

    const reply = data.candidates?.[0]?.content?.parts?.[0]?.text || 'Afuwa, ban samu amsar sakonku ba. Sake jarrabawa.';
    res.json({ reply });

  } catch (err) {
    console.error('Server error:', err);
    res.status(500).json({ error: 'Kuskure daga uwar garke (Internal Server Error).' });
  }
});

app.listen(PORT, () => {
  console.log(`Server yana aiki a port ${PORT}`);
});
