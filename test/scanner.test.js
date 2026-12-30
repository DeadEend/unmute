import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { scan } from '../src/scanner.js';

describe('Unmute scanner', () => {
  it('detects all supported suppression patterns', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'unmute-test-'));

    try {
      fs.writeFileSync(
        path.join(root, 'sample.js'),
        [
          'const a = 1; // eslint-disable-line no-unused-vars',
          '// eslint-disable-next-line no-console',
          '/* eslint-disable no-alert */',
          'const b = 2; // NOSONAR',
          '// @ts-ignore',
          '// @ts-expect-error',
          'it.skip("skipped", () => {});',
          'test.skip("skipped", () => {});',
          'describe.skip("skipped", () => {});',
          'xit("skipped", () => {});',
          'xtest("skipped", () => {});'
        ].join('\n')
      );

      const results = scan(root);

      assert.equal(results.length, 11);
      assert.ok(results.some(item => item.type === 'nosonar'));
      assert.ok(results.some(item => item.type === 'eslint-disable'));
      assert.ok(results.some(item => item.type === 'ts-ignore'));
      assert.ok(results.some(item => item.type === 'ts-expect-error'));
      assert.equal(
        results.filter(item => item.type === 'skipped-test').length,
        5
      );
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  it('returns an empty array when no suppressions exist', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'unmute-empty-'));

    try {
      fs.writeFileSync(path.join(root, 'clean.js'), 'const value = 42;\n');
      assert.deepEqual(scan(root), []);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
});
