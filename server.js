const express = require('express');
const path = require('path');

const app = express();
const distDir = path.join(__dirname, 'dist');

// Runtime env exposed to frontend
app.get('/env.js', (_req, res) => {
  const key = process.env.GEMINI_API_KEY || '';
  res.set('Content-Type', 'application/javascript');
  res.set('Cache-Control', 'no-store');
  res.send(
    'window.RUNTIME_CONFIG = window.RUNTIME_CONFIG || {}; window.RUNTIME_CONFIG.GEMINI_API_KEY = ' +
      JSON.stringify(key) + ';'
  );
});

// Serve static files
app.use(express.static(distDir, { index: 'index.html', fallthrough: true }));

// SPA fallback (Express v5-safe catch-all). Keep after /env.js and static.
// Use a regex path which is supported by path-to-regexp v6.
app.get(/.*/, (_req, res) => {
  res.sendFile(path.join(distDir, 'index.html'));
});

const port = process.env.PORT || 8080;
app.listen(port, '0.0.0.0', () => {
  console.log(`Server listening on ${port}`);
});
