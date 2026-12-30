import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { scan } from '../src/scanner.js';

function createTempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'unmute-test-'));
}

describe('Unmute scanner', () => {
  it('detects all supported suppression patterns', () => {
    const root = createTempDir();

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
          'xtest("skipped", () => {});',
          'suite.skip("skipped", () => {});',
          'specify.skip("skipped", () => {});'
        ].join('\n')
      );

      const results = scan(root);

      assert.equal(results.length, 13);
      assert.equal(
        results.filter(item => item.type === 'skipped-test').length,
        7
      );
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  it('returns no findings for clean files', () => {
    const root = createTempDir();

    try {
      fs.writeFileSync(
        path.join(root, 'clean.js'),
        'const value = 42;\n'
      );

      assert.deepEqual(scan(root), []);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  it('does not ignore similarly named files in external repositories', () => {
    const root = createTempDir();

    try {
      fs.mkdirSync(path.join(root, 'src'));
      fs.writeFileSync(
        path.join(root, 'src', 'scanner.js'),
        '// eslint-disable-next-line no-console'
      );

      const results = scan(root);

      assert.equal(results.length, 1);
      assert.equal(results[0].file, 'src/scanner.js');
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  it('ignores generated directories', () => {
    const root = createTempDir();

    try {
      fs.mkdirSync(path.join(root, 'node_modules'));
      fs.mkdirSync(path.join(root, 'dist'));

      fs.writeFileSync(
        path.join(root, 'node_modules', 'bad.js'),
        '// NOSONAR'
      );

      fs.writeFileSync(
        path.join(root, 'dist', 'bad.js'),
        '// NOSONAR'
      );

      fs.writeFileSync(
        path.join(root, 'good.js'),
        '// NOSONAR'
      );

      const results = scan(root);

      assert.equal(results.length, 1);
      assert.equal(results[0].file, 'good.js');
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  it('supports custom file exclusions', () => {
    const root = createTempDir();

    try {
      fs.writeFileSync(
        path.join(root, 'ignored.js'),
        '// NOSONAR'
      );

      fs.writeFileSync(
        path.join(root, 'included.js'),
        '// NOSONAR'
      );

      const results = scan(root, {
        excludeFiles: ['ignored.js']
      });

      assert.equal(results.length, 1);
      assert.equal(results[0].file, 'included.js');
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
});
