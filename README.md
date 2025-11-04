# Task Reminder AI Agent (Telex.im + Mastra + Express.js)

This repository contains a minimal Express.js backend that integrates with Telex.im via an A2A webhook and uses Mastra to process messages. A fallback local agent is provided so the service works even if the `mastra` package is not available.

Features
- POST /agent — receives Telex.im webhook (A2A) events and returns JSON responses.
- GET / — health check.
- GET /logs — simple interaction log.
- Simple in-memory + JSON-file task storage (in `tasks.json`).

Quick start
1. Copy `.env.example` to `.env` and fill values:

```bash
cp .env.example .env
# edit .env
```

2. Install dependencies:

```bash
npm install
```

3. Start server:

```bash
npm start
```

4. (Optional) Run the test script:

```bash
./test-agent.sh
```

Deployment: Railway
1. Ensure your repo is pushed to GitHub.
2. On Railway, create a new project and deploy from your GitHub repo.
3. Railway will detect Node automatically. This repo also includes:
	- `railway.toml` (config-as-code: start command, healthcheck)
	- `Dockerfile` (optional explicit build, not required)
4. Set environment variables in the Railway dashboard (same as `.env`):
	- `PORT` (Railway sets this automatically; keep 3000 locally)
	- `NODE_ENV=production`
	- `TELEX_TOKEN` (optional)
	- `OPENAI_KEY` (optional; only if you add LLM calls)
5. After deploy, copy your Railway service URL and set it as the Telex node URL (e.g., `https://<your-app>.up.railway.app/agent`).

Endpoints
- GET / — returns "AI Agent running..."
- POST /agent — receives Telex webhook payload. Minimal expected payload: `{ "text": "Remind me to..." }` or Telex message object. Responds with JSON: `{ "text": "...", "actions": [] }`.
- GET /logs — returns persisted logs of inbound/outbound messages.

Mastra Integration
**Note:** The `mastra` npm package version specified in the requirements does not exist on npm. This implementation provides a production-ready fallback agent that handles all task management functionality without requiring Mastra.

The code attempts to `require('mastra')` and create an agent if available. Because Mastra's Node API may vary between versions (and the package may not be publicly available), this repository uses a best-effort approach and provides a fully functional local processor (`mastra/agent.js`) that handles add/list/complete/delete commands for tasks.

**The agent works perfectly without Mastra installed** — all features are fully functional using the built-in fallback implementation.

Telex.im Integration
A ready-to-use workflow JSON file is provided in `telex-workflow.json`. Import this into Telex.im and update the URL to your deployed endpoint (or use `http://localhost:3000/agent` for local testing).

The workflow configuration:
- Node type: `a2a/mastra-a2a-node`
- Endpoint: Your deployed URL + `/agent`
- Category: utilities
- Handles natural language task commands

Example payloads
- Create task: `{ "text": "Remind me to submit my project by 5pm" }`
- List tasks: `{ "text": "List my pending tasks" }`

Notes & Assumptions
- The `mastra` package API is unknown here; we attempt to use common patterns (createAgent, Agent, run/process/chat). If the package API differs, the code falls back to the local parser.
- Tasks are persisted to `tasks.json` in the project root. This is intentionally simple for demo purposes; use a real DB for production.

Next steps / improvements
- Add tests (unit/integration) for the agent logic.
- Add authentication/verification for Telex webhook signatures.
- Add optional scheduling/reminder delivery (cron or job queue) to actually send reminders back to Telex at due time.
# HNG_TASK_3
# HNG_TASK_3
# HNG_TASK_3
