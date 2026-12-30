import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';

import { addTask, getState } from '../src/state.js';
import { startNextTask } from '../src/engine.js';

function createTempDir() {
  return fs.mkdtempSync(
    path.join(os.tmpdir(), 'unmute-engine-test-')
  );
}

function cleanupRepository(root) {
  const repositoryId = crypto
    .createHash('sha256')
    .update(fs.realpathSync(root))
    .digest('hex')
    .slice(0, 24);

  fs.rmSync(
    path.join(process.cwd(), '.unmute', 'repositories', repositoryId),
    { recursive: true, force: true }
  );

  fs.rmSync(root, { recursive: true, force: true });
}

describe('Unmute execution engine', () => {
  it('starts the highest-priority pending task', () => {
    const root = createTempDir();

    try {
      addTask({
        id: 'low-task',
        priority: 'low'
      }, root);

      addTask({
        id: 'critical-task',
        priority: 'critical'
      }, root);

      const result = startNextTask(root);

      assert.equal(result.started, true);
      assert.equal(result.task.id, 'critical-task');
      assert.equal(result.task.status, 'in_progress');
      assert.equal(result.task.attempts, 1);

      const state = getState(root);
      assert.equal(
        state.tasks.find(task => task.id === 'critical-task').status,
        'in_progress'
      );
    } finally {
      cleanupRepository(root);
    }
  });

  it('handles an empty task queue', () => {
    const root = createTempDir();

    try {
      const result = startNextTask(root);

      assert.equal(result.started, false);
      assert.equal(result.reason, 'No pending tasks available');
    } finally {
      cleanupRepository(root);
    }
  });

  it('increments attempts when a task starts', () => {
    const root = createTempDir();

    try {
      addTask({
        id: 'retry-task',
        attempts: 1
      }, root);

      const result = startNextTask(root);

      assert.equal(result.started, true);
      assert.equal(result.task.attempts, 2);
      assert.equal(getState(root).tasks[0].attempts, 2);
    } finally {
      cleanupRepository(root);
    }
  });
});
