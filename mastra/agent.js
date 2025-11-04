/**
 * mastra/agent.js
 *
 * Wrapper around Mastra agent usage. If `mastra` package is present and usable,
 * this will attempt to construct and run a Mastra agent. If not available,
 * it falls back to a small local parser/assistant that manages simple tasks.
 *
 * Exports: processMessage({text, user, raw}) => Promise<{text, actions: []}> 
 */

const fs = require('fs');
const path = require('path');
const TASKS_PATH = path.join(__dirname, '..', 'tasks.json');

let useMastra = false;
let mastra = null;
try {
  mastra = require('mastra');
  // If mastra exposes an Agent factory we can use it here. We'll attempt to
  // instantiate a generic agent and use its run/process API. This is best-effort
  // because different mastra versions may have different APIs.
  useMastra = !!mastra;
} catch (e) {
  useMastra = false;
}

// Load/save tasks
function loadTasks() {
  try {
    if (fs.existsSync(TASKS_PATH)) return JSON.parse(fs.readFileSync(TASKS_PATH));
  } catch (e) {
    console.error('Failed to read tasks:', e.message);
  }
  return [];
}
function saveTasks(tasks) {
  try {
    fs.writeFileSync(TASKS_PATH, JSON.stringify(tasks, null, 2));
  } catch (e) {
    console.error('Failed to write tasks:', e.message);
  }
}

let tasks = loadTasks();

// Simple helper to parse times (very naive) - captures "by 5pm", "tomorrow", etc.
function parseDue(text) {
  const m = text.match(/by\s+(\d{1,2}(?::\d{2})?\s*(?:am|pm)?)/i);
  if (m) return m[1];
  if (/tomorrow/i.test(text)) return 'tomorrow';
  return null;
}

// Minimal fallback agent implementation
async function fallbackProcess({ text, user }) {
  const lowered = text.toLowerCase();

  // Create task
  if (/remind me to|remind me|add (a )?task|create (a )?reminder/.test(lowered)) {
    const due = parseDue(text);
    const id = tasks.length + 1;
    const task = { id, text: text, due: due || null, done: false, user: user || null };
    tasks.push(task);
    saveTasks(tasks);
    return { text: `Task added: "${text}"${due ? ` (due ${due})` : ''}`, actions: [] };
  }

  // List tasks
  if (/list|show|pending|what (are )?my tasks|my pending tasks/.test(lowered)) {
    const pending = tasks.filter(t => !t.done);
    if (pending.length === 0) return { text: 'You have no pending tasks.', actions: [] };
    const lines = pending.map(t => `#${t.id} ${t.text}${t.due ? ` (due ${t.due})` : ''}`);
    return { text: `Pending tasks:\n${lines.join('\n')}`, actions: [] };
  }

  // Complete task
  const completeMatch = lowered.match(/complete (task )?#?(\d+)/);
  if (completeMatch) {
    const id = parseInt(completeMatch[2], 10);
    const t = tasks.find(x => x.id === id);
    if (!t) return { text: `Task #${id} not found.`, actions: [] };
    t.done = true;
    saveTasks(tasks);
    return { text: `Marked task #${id} as completed.`, actions: [] };
  }

  // Delete task
  const delMatch = lowered.match(/delete (task )?#?(\d+)/);
  if (delMatch) {
    const id = parseInt(delMatch[2], 10);
    const idx = tasks.findIndex(x => x.id === id);
    if (idx === -1) return { text: `Task #${id} not found.`, actions: [] };
    const removed = tasks.splice(idx, 1);
    saveTasks(tasks);
    return { text: `Deleted task #${id}: ${removed[0].text}`, actions: [] };
  }

  // Help / unknown
  if (/help|how do i|what can you do|commands/.test(lowered)) {
    return {
      text: 'I can help you add, list, complete, and delete tasks. Examples:\n- Remind me to submit my project by 5pm\n- List my pending tasks\n- Complete task #2',
      actions: []
    };
  }

  // Default fallback reply
  return { text: "Sorry, I didn't understand that. Say 'help' for commands.", actions: [] };
}

// If Mastra is available, attempt to construct an agent. Because Mastra APIs
// vary, this uses a best-effort approach: look for Agent/Client constructs.
let mastraAgentInstance = null;
if (useMastra) {
  try {
    // Hypothetical API: mastra.createAgent or new mastra.Agent
    if (typeof mastra.createAgent === 'function') {
      mastraAgentInstance = mastra.createAgent({
        name: 'task_reminder_agent',
        prompt: 'You are a helpful task assistant that helps users create and track tasks. Keep responses short and conversational.'
      });
    } else if (typeof mastra.Agent === 'function') {
      mastraAgentInstance = new mastra.Agent({
        name: 'task_reminder_agent',
        system: 'You are a helpful task assistant that helps users create and track tasks. Keep responses short and conversational.'
      });
    }
  } catch (e) {
    console.warn('Mastra agent creation failed, falling back:', e.message);
    mastraAgentInstance = null;
    useMastra = false;
  }
}

async function processWithMastra({ text, user, raw }) {
  // Best-effort: call a method like run/process on mastraAgentInstance
  try {
    if (!mastraAgentInstance) throw new Error('No mastra instance');
    if (typeof mastraAgentInstance.run === 'function') {
      const out = await mastraAgentInstance.run({ input: text, user, metadata: raw });
      // Expect string or object
      if (typeof out === 'string') return { text: out, actions: [] };
      if (out && typeof out === 'object') return out;
    }
    if (typeof mastraAgentInstance.process === 'function') {
      const out = await mastraAgentInstance.process(text, { user, raw });
      if (typeof out === 'string') return { text: out, actions: [] };
      if (out && typeof out === 'object') return out;
    }
    // If mastra provides a chat or complete style API
    if (typeof mastraAgentInstance.chat === 'function') {
      const out = await mastraAgentInstance.chat([{ role: 'user', content: text }]);
      if (out && out.length) return { text: out[0].content || String(out[0]), actions: [] };
    }
  } catch (e) {
    console.warn('Mastra processing failed, falling back:', e.message);
  }
  // Fall back to local handler if Mastra doesn't respond as expected
  return fallbackProcess({ text, user });
}

module.exports = {
  processMessage: async function (opts) {
    if (useMastra) return processWithMastra(opts);
    return fallbackProcess(opts);
  },
  // Expose tasks for tests or other modules
  _internal: {
    tasks,
    loadTasks,
    saveTasks,
  }
};
