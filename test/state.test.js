import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';

import {
  getState,
  addTask,
  moveTask
} from '../src/state.js';

function createTempDir() {
  return fs.mkdtempSync(
    path.join(os.tmpdir(), 'unmute-state-test-')
  );
}

function getRepositoryId(repositoryPath) {
  return crypto
    .createHash('sha256')
    .update(fs.realpathSync(repositoryPath))
    .digest('hex')
    .slice(0, 24);
}

describe('Unmute repository state', () => {
  it('keeps state and task status isolated between repositories', () => {
    const repoA = createTempDir();
    const repoB = createTempDir();

    const stateRoot = path.join(
      process.cwd(),
      '.unmute',
      'repositories'
    );

    const repoAId = getRepositoryId(repoA);
    const repoBId = getRepositoryId(repoB);

    try {
      const taskA = addTask(
        { title: 'Fix Project A issue' },
        repoA
      );

      const taskB = addTask(
        { title: 'Fix Project B issue' },
        repoB
      );

      const stateA = getState(repoA);
      const stateB = getState(repoB);

      // Each repository has its own state file.
      assert.notEqual(repoAId, repoBId);

      assert.ok(
        fs.existsSync(
          path.join(stateRoot, repoAId, 'state.json')
        )
      );

      assert.ok(
        fs.existsSync(
          path.join(stateRoot, repoBId, 'state.json')
        )
      );

      // Tasks do not appear in the other repository.
      assert.equal(stateA.tasks.length, 1);
      assert.equal(stateB.tasks.length, 1);

      assert.equal(stateA.tasks[0].id, taskA);
      assert.equal(stateB.tasks[0].id, taskB);

      // Completing Project A's task does not affect Project B.
      assert.equal(
        moveTask(taskA, 'completed', 'Test evidence', repoA),
        true
      );

      assert.equal(getState(repoA).tasks[0].status, 'completed');
      assert.equal(getState(repoB).tasks[0].status, 'pending');
    } finally {
      fs.rmSync(repoA, { recursive: true, force: true });
      fs.rmSync(repoB, { recursive: true, force: true });

      fs.rmSync(
        path.join(stateRoot, repoAId),
        { recursive: true, force: true }
      );

      fs.rmSync(
        path.join(stateRoot, repoBId),
        { recursive: true, force: true }
      );
    }
  });
});
