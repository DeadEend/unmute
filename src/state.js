import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const STATE_DIR = path.join(process.cwd(), '.unmute');
const STATE_PATH = path.join(STATE_DIR, 'state.json');

function loadState() {
  try {
    return JSON.parse(fs.readFileSync(STATE_PATH, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return { tasks: [] };
    throw error;
  }
}

function saveState(state) {
  fs.mkdirSync(STATE_DIR, { recursive: true });

  const tempPath = `${STATE_PATH}.${process.pid}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(state, null, 2), {
    encoding: 'utf8',
    mode: 0o600
  });

  fs.renameSync(tempPath, STATE_PATH);
}

export function getState() {
  return loadState();
}

export function setState(tasks) {
  saveState({ tasks });
}

export function addTask(task) {
  const state = loadState();

  const newTask = {
    ...task,
    id: task.id || crypto.randomUUID(),
    status: task.status || 'pending',
    attempts: task.attempts || 0,
    createdAt: task.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  if (!state.tasks.some(item => item.id === newTask.id)) {
    state.tasks.push(newTask);
    saveState(state);
  }

  return newTask.id;
}

export function moveTask(taskId, status, evidence = null) {
  const allowed = ['pending', 'in_progress', 'completed', 'failed'];

  if (!allowed.includes(status)) {
    throw new Error(`Invalid task status: ${status}`);
  }

  const state = loadState();
  const task = state.tasks.find(item => item.id === taskId);

  if (!task) return false;

  task.status = status;
  task.updatedAt = new Date().toISOString();

  if (status === 'in_progress') {
    task.attempts = (task.attempts || 0) + 1;
    task.startedAt = task.updatedAt;
  }

  if (status === 'completed') {
    task.completedAt = task.updatedAt;
  }

  if (evidence !== null) {
    task.verificationEvidence = evidence;
  }

  saveState(state);
  return true;
}

export function resetInProgress() {
  const state = loadState();
  let recovered = 0;

  for (const task of state.tasks) {
    if (task.status === 'in_progress') {
      task.status = 'pending';
      task.updatedAt = new Date().toISOString();
      task.recoveredAt = task.updatedAt;
      recovered++;
    }
  }

  if (recovered > 0) saveState(state);

  return {
    pending: state.tasks.filter(task => task.status === 'pending'),
    recovered
  };
}
