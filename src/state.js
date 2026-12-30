
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const STATE_ROOT = path.join(process.cwd(), '.unmute');

function getRepositoryInfo(targetPath = process.cwd()) {
  const absolutePath = path.resolve(targetPath);

  if (!fs.existsSync(absolutePath)) {
    throw new Error(`Repository does not exist: ${absolutePath}`);
  }

  const repositoryPath = fs.realpathSync(absolutePath);

  if (!fs.statSync(repositoryPath).isDirectory()) {
    throw new Error(`Repository path is not a directory: ${repositoryPath}`);
  }

  const rootPath = fs.realpathSync(process.cwd());

  // Preserve the existing state file for Unmute itself.
  if (repositoryPath === rootPath) {
    return {
      repositoryPath,
      repositoryId: 'unmute-self',
      statePath: path.join(STATE_ROOT, 'state.json')
    };
  }

  const repositoryId = crypto
    .createHash('sha256')
    .update(repositoryPath)
    .digest('hex')
    .slice(0, 24);

  return {
    repositoryPath,
    repositoryId,
    statePath: path.join(
      STATE_ROOT,
      'repositories',
      repositoryId,
      'state.json'
    )
  };
}

function loadState(targetPath = process.cwd()) {
  const repository = getRepositoryInfo(targetPath);

  try {
    const state = JSON.parse(
      fs.readFileSync(repository.statePath, 'utf8')
    );

    if (!Array.isArray(state.tasks)) {
      throw new Error('Invalid state file: tasks must be an array');
    }

    return {
      ...state,
      repositoryPath: repository.repositoryPath,
      repositoryId: repository.repositoryId
    };
  } catch (error) {
    if (error.code === 'ENOENT') {
      return {
        repositoryPath: repository.repositoryPath,
        repositoryId: repository.repositoryId,
        tasks: []
      };
    }

    throw error;
  }
}

function saveState(state, targetPath = process.cwd()) {
  const repository = getRepositoryInfo(targetPath);

  fs.mkdirSync(path.dirname(repository.statePath), {
    recursive: true
  });

  const data = {
    repositoryPath: repository.repositoryPath,
    repositoryId: repository.repositoryId,
    tasks: state.tasks
  };

  const tempPath = `${repository.statePath}.${process.pid}.tmp`;

  fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), {
    encoding: 'utf8',
    mode: 0o600
  });

  fs.renameSync(tempPath, repository.statePath);
}

export function getState(targetPath = process.cwd()) {
  return loadState(targetPath);
}

export function setState(tasks, targetPath = process.cwd()) {
  if (!Array.isArray(tasks)) {
    throw new Error('Tasks must be an array');
  }

  saveState({ tasks }, targetPath);
}

export function addTask(task, targetPath = process.cwd()) {
  const state = loadState(targetPath);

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
    saveState(state, targetPath);
  }

  return newTask.id;
}

export function moveTask(
  taskId,
  status,
  evidence = null,
  targetPath = process.cwd()
) {
  const allowed = ['pending', 'in_progress', 'completed', 'failed'];

  if (!allowed.includes(status)) {
    throw new Error(`Invalid task status: ${status}`);
  }

  const state = loadState(targetPath);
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

  if (status === 'failed') {
    task.failedAt = task.updatedAt;
  }

  if (evidence !== null) {
    task.verificationEvidence = evidence;
  }

  saveState(state, targetPath);
  return true;
}

export function resetInProgress(targetPath = process.cwd()) {
  const state = loadState(targetPath);
  let recovered = 0;

  for (const task of state.tasks) {
    if (task.status === 'in_progress') {
      task.status = 'pending';
      task.updatedAt = new Date().toISOString();
      task.recoveredAt = task.updatedAt;
      recovered++;
    }
  }

  if (recovered > 0) {
    saveState(state, targetPath);
  }

  return {
    pending: state.tasks.filter(task => task.status === 'pending'),
    recovered
  };
}
