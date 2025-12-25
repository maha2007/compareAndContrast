import express from 'express';
import cors from 'cors';
import multer from 'multer';
import { callGemini } from './api/gemini.js';
import { callClaude, analyzeResponses } from './api/claude.js';
import { callOpenAI } from './api/openai.js';
import { processFile } from './utils/fileProcessor.js';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Configure multer for file uploads (memory storage)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 20 * 1024 * 1024, // 20MB max file size
  },
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(join(__dirname, 'public')));

// API endpoint to compare AI models
app.post('/api/compare', upload.single('file'), async (req, res) => {
  try {
    const { prompt } = req.body;
    const file = req.file;

    if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
      return res.status(400).json({ error: 'Prompt is required and must be a non-empty string' });
    }

    // Process file if provided
    let fileData = null;
    if (file) {
      try {
        fileData = await processFile(file);
      } catch (error) {
        return res.status(400).json({ error: error.message });
      }
    }

    // Call all three APIs in parallel
    const results = await Promise.allSettled([
      callGemini(prompt, fileData).then(text => ({ model: 'gemini', text, error: null })),
      callClaude(prompt, fileData).then(text => ({ model: 'claude', text, error: null })),
      callOpenAI(prompt, fileData).then(text => ({ model: 'openai', text, error: null })),
    ]);

    // Format responses
    const responses = results.map((result, index) => {
      const modelNames = ['gemini', 'claude', 'openai'];
      if (result.status === 'fulfilled') {
        return result.value;
      } else {
        return {
          model: modelNames[index],
          text: null,
          error: result.reason.message || 'Unknown error occurred',
        };
      }
    });

    res.json({ responses });
  } catch (error) {
    console.error('Error in /api/compare:', error);
    res.status(500).json({ error: error.message || 'Internal server error' });
  }
});

// API endpoint to analyze and highlight overlapping text
app.post('/api/analyze', async (req, res) => {
  try {
    const { geminiText, claudeText, openaiText } = req.body;

    if (!geminiText || !claudeText || !openaiText) {
      return res.status(400).json({ error: 'All three response texts are required' });
    }

    // Call Claude to analyze the responses
    const analysis = await analyzeResponses(geminiText, claudeText, openaiText);

    res.json({ analysis });
  } catch (error) {
    console.error('Error in /api/analyze:', error);
    res.status(500).json({ error: error.message || 'Internal server error' });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log('Open your browser and navigate to the URL above');
});

