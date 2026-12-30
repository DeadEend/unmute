import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { verify } from '../src/verifier.js';

function createTempDir() {
  return fs.mkdtempSync(
    path.join(os.tmpdir(), 'unmute-verifier-test-')
  );
}

function createPackage(root, scripts) {
  fs.writeFileSync(
    path.join(root, 'package.json'),
    JSON.stringify({
      name: 'verifier-test',
      version: '1.0.0',
      scripts
    }, null, 2)
  );
}

describe('Unmute verifier', () => {
  it('passes when all required checks succeed', () => {
    const root = createTempDir();

    try {
      const success = 'node -e "process.exit(0)"';

      createPackage(root, {
        test: success,
        lint: success,
        typecheck: success
      });

      const report = verify(root);

      assert.equal(report.ok, true);
      assert.equal(report.checks.test.status, 'passed');
      assert.equal(report.checks.lint.status, 'passed');
      assert.equal(report.checks.typecheck.status, 'passed');
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  it('reports missing required scripts', () => {
    const root = createTempDir();

    try {
      createPackage(root, {
        test: 'node -e "process.exit(0)"'
      });

      const report = verify(root);

      assert.equal(report.ok, false);
      assert.equal(report.checks.test.status, 'passed');
      assert.equal(report.checks.lint.status, 'missing');
      assert.equal(report.checks.typecheck.status, 'missing');
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  it('reports failed checks', () => {
    const root = createTempDir();

    try {
      const success = 'node -e "process.exit(0)"';
      const failure = 'node -e "process.exit(1)"';

      createPackage(root, {
        test: success,
        lint: failure,
        typecheck: success
      });

      const report = verify(root);

      assert.equal(report.ok, false);
      assert.equal(report.checks.test.status, 'passed');
      assert.equal(report.checks.lint.status, 'failed');
      assert.equal(report.checks.typecheck.status, 'passed');
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  it('rejects repositories without package.json', () => {
    const root = createTempDir();

    try {
      assert.throws(
        () => verify(root),
        /package.json not found/
      );
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
});
