const express = require('express');
const https = require('https');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/search', (req, res) => {
  const { q, start = 1 } = req.query;
  const apiKey = req.headers['x-api-key'] || process.env.GOOGLE_API_KEY || '';
  const cseId = req.headers['x-cse-id'] || process.env.GOOGLE_CSE_ID || '';

  if (!q) return res.status(400).json({ error: 'クエリが必要です' });
  if (!apiKey || !cseId) {
    return res.status(400).json({ error: 'Google API KeyとCSE IDが必要です' });
  }

  const params = new URLSearchParams({
    key: apiKey,
    cx: cseId,
    q,
    searchType: 'image',
    num: 10,
    start: String(start),
  });

  const url = `https://www.googleapis.com/customsearch/v1?${params}`;

  https.get(url, (apiRes) => {
    let data = '';
    apiRes.on('data', chunk => data += chunk);
    apiRes.on('end', () => {
      try {
        const json = JSON.parse(data);
        res.status(apiRes.statusCode).json(json);
      } catch {
        res.status(500).json({ error: 'レスポンスの解析に失敗しました' });
      }
    });
  }).on('error', (e) => {
    res.status(500).json({ error: e.message });
  });
});

app.listen(PORT, () => {
  console.log(`\x1b[32m✓\x1b[0m サーバー起動: \x1b[36mhttp://localhost:${PORT}\x1b[0m`);
});
