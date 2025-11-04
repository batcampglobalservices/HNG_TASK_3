const express = require('express');
const router = express.Router();
const mastraAgent = require('../mastra/agent');

module.exports = ({ logs, saveLogs } = {}) => {
  // POST /agent - receives Telex.im events (A2A)
  router.post('/agent', async (req, res) => {
    try {
      const payload = req.body || {};

      // Basic validation: expect a `text` field from Telex message
      const text = payload.text || (payload.message && payload.message.text) || '';
      if (!text) {
        return res.status(400).json({ error: 'Missing text in payload' });
      }

      // Optionally capture user/context info
      const user = payload.user || payload.from || payload.sender || null;

      // Process with Mastra agent (or fallback if Mastra unavailable)
      const response = await mastraAgent.processMessage({ text, user, raw: payload });

      // Log the interaction
      if (logs) {
        logs.push({ ts: new Date().toISOString(), in: text, out: response, user });
        try { saveLogs && saveLogs(logs); } catch (e) { /* ignore */ }
      }

      // Return response in the expected Telex JSON format
      return res.json(response);
    } catch (err) {
      console.error('Error in /agent:', err);
      return res.status(500).json({ error: 'Failed to process message' });
    }
  });

  return router;
};
