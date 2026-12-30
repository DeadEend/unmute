import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import unmute, * as api from '../src/index.js';

describe('Unmute public API', () => {
  const expectedFunctions = [
    'getState',
    'setState',
    'addTask',
    'moveTask',
    'resetInProgress',
    'getNextTask',
    'getPendingTasks',
    'canRetryTask',
    'startNextTask'
  ];

  it('exports all expected functions by name', () => {
    for (const name of expectedFunctions) {
      assert.equal(typeof api[name], 'function', `${name} should be exported`);
    }
  });

  it('exports all expected functions through the default API', () => {
    for (const name of expectedFunctions) {
      assert.equal(typeof unmute[name], 'function', `${name} should exist in default API`);
    }
  });
});
