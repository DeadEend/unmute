
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';

import { addTask, moveTask } from '../src/state.js';
import {
  getNextTask,
  getPendingTasks,
  canRetryTask
} from '../src/queue.js';

function createTempDir() {
  return fs.mkdtempSync(
    path.join(os.tmpdir(), 'unmute-queue-test-')
  );
}

function cleanupRepository(root) {
  const repositoryId = crypto
    .createHash('sha256')
    .update(fs.realpathSync(root))
    .digest('hex')
    .slice(0, 24);

  const statePath = path.join(
    process.cwd(),
    '.unmute',
    'repositories',
    repositoryId
  );

  fs.rmSync(statePath, { recursive: true, force: true });
  fs.rmSync(root, { recursive: true, force: true });
}

describe('Unmute task queue', () => {
  it('selects the highest-priority pending task', () => {
    const root = createTempDir();

    try {
      addTask({
        id: 'low-task',
        title: 'Low priority',
        priority: 'low'
      }, root);

      addTask({
        id: 'critical-task',
        title: 'Critical priority',
        priority: 'critical'
      }, root);

      addTask({
        id: 'high-task',
        title: 'High priority',
        priority: 'high'
      }, root);

      assert.equal(getNextTask(root).id, 'critical-task');
    } finally {
      cleanupRepository(root);
    }
  });

  it('excludes tasks that are not pending', () => {
    const root = createTempDir();

    try {
      addTask({
        id: 'completed-task',
        title: 'Completed task'
      }, root);

      addTask({
        id: 'pending-task',
        title: 'Pending task'
      }, root);

      moveTask('completed-task', 'completed', null, root);

      assert.equal(getNextTask(root).id, 'pending-task');
      assert.equal(getPendingTasks(root).length, 1);
    } finally {
      cleanupRepository(root);
    }
  });

  it('enforces the retry limit', () => {
    assert.equal(
      canRetryTask({ status: 'failed', attempts: 0 }),
      true
    );

    assert.equal(
      canRetryTask({ status: 'failed', attempts: 2 }),
      true
    );

    assert.equal(
      canRetryTask({ status: 'failed', attempts: 3 }),
      false
    );

    assert.equal(
      canRetryTask({ status: 'completed', attempts: 0 }),
      false
    );
  });
});

