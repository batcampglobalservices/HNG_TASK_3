require('dotenv').config();
const express = require('express');
const bodyParser = require('express').json;
const agentRouter = require('./routes/agent');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(bodyParser());

// Basic in-memory logs (also persisted to logs.json)
const LOGS_PATH = path.join(__dirname, 'logs.json');
function loadLogs() {
  try {
    if (fs.existsSync(LOGS_PATH)) return JSON.parse(fs.readFileSync(LOGS_PATH));
  } catch (e) {
    console.error('Failed to read logs:', e.message);
  }
  return [];
}
function saveLogs(logs) {
  try {
    fs.writeFileSync(LOGS_PATH, JSON.stringify(logs, null, 2));
  } catch (e) {
    console.error('Failed to write logs:', e.message);
  }
}

const logs = loadLogs();

// Mount agent route: accepts Telex.im POSTs
app.use('/', agentRouter({ logs, saveLogs }));

app.get('/', (req, res) => {
  res.send('AI Agent running...');
});

app.get('/logs', (req, res) => {
  res.json({ logs });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal Server Error' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
