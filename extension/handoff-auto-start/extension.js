const vscode = require('vscode');
const fs = require('fs');
const os = require('os');
const path = require('path');

const handoffDir = path.join(os.tmpdir(), 'kiro-handoffs');
const settleMs = 1500;
const pollMs = 3000;
const resendAfterMs = 60 * 60 * 1000;

function normalizePath(value) {
  return value
    .trim()
    .replace(/^["'`]+|["'`]+$/g, '')
    .replace(/[\\/]+/g, '/')
    .replace(/\/$/, '')
    .toLowerCase();
}

function handoffHeader(file) {
  const header = {};
  const lines = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/, 5);
  for (const line of lines) {
    const match = /^\s*#*\s*(Workspace|Session):\s*(.+)$/i.exec(line.replace(/[*`]/g, ''));
    if (match) header[match[1].toLowerCase()] = match[2].trim();
  }
  return header;
}

function sessionModel(sessionId) {
  if (!/^sess_[0-9a-f-]+$/i.test(sessionId || '')) return undefined;
  const root = path.join(os.homedir(), '.kiro', 'sessions');
  for (const bucket of fs.readdirSync(root)) {
    const file = path.join(root, bucket, sessionId, 'session.json');
    if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf8')).modelId;
  }
  return undefined;
}

function claim(marker) {
  try {
    fs.writeFileSync(marker, '', { flag: 'wx' });
    return true;
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
  }
  if (Date.now() - fs.statSync(marker).mtimeMs < resendAfterMs) return false;
  const now = new Date();
  fs.utimesSync(marker, now, now);
  return true;
}

function activate(context) {
  const folders = (vscode.workspace.workspaceFolders || []).map((folder) => normalizePath(folder.uri.fsPath));
  if (folders.length === 0) return;

  const log = vscode.window.createOutputChannel('Handoff Auto-Start', { log: true });
  const claimsDir = path.join(context.globalStorageUri.fsPath, 'sent');
  const startedAt = Date.now();
  const attempted = new Map();
  let pollTimer;
  let lastProblem;

  async function launch(name) {
    const file = path.join(handoffDir, name);
    const header = handoffHeader(file);
    if (!header.workspace || !folders.includes(normalizePath(header.workspace))) return;
    const marker = path.join(claimsDir, name);
    if (!claim(marker)) return;
    let sessionId;
    let modelId;
    try {
      modelId = sessionModel(header.session);
      if (modelId) await vscode.commands.executeCommand('kiro.agentModels.setLastSelectedModel', { modelId });
      ({ sessionId } = await vscode.commands.executeCommand('kiroAgent.sessions.create'));
    } catch (error) {
      fs.rmSync(marker, { force: true });
      throw error;
    }
    await vscode.commands.executeCommand('kiroAgent.viewSession', sessionId);
    log.info(`Starting session ${sessionId} (model ${modelId || 'last selected'}) for ${file}`);
    await vscode.commands.executeCommand('kiroAgent.sessions.sendPrompt', sessionId, `Continue from the handoff at ${file}`);
  }

  function poll() {
    try {
      fs.mkdirSync(handoffDir, { recursive: true });
      fs.mkdirSync(claimsDir, { recursive: true });
      const now = Date.now();
      for (const name of fs.readdirSync(handoffDir)) {
        if (!name.toLowerCase().endsWith('.md')) continue;
        const { mtimeMs } = fs.statSync(path.join(handoffDir, name));
        if (mtimeMs < startedAt || now - mtimeMs < settleMs || attempted.get(name) === mtimeMs) continue;
        attempted.set(name, mtimeMs);
        launch(name).catch((error) => log.error(`Handoff ${name} failed: ${error.message}`));
      }
      if (lastProblem) log.info(`Polling ${handoffDir} again`);
      lastProblem = undefined;
    } catch (error) {
      if (error.message !== lastProblem) log.warn(`Cannot poll ${handoffDir} (${error.message}); retrying`);
      lastProblem = error.message;
    }
  }

  log.info(`Polling ${handoffDir} every ${pollMs} ms for ${folders.join(', ')}`);
  pollTimer = setInterval(poll, pollMs);
  context.subscriptions.push(log, { dispose: () => clearInterval(pollTimer) });
}

function deactivate() {}

module.exports = { activate, deactivate };
