
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { scan } from './scanner.js';

export function verify(targetPath = process.cwd()) {
  const root = path.resolve(targetPath);

  if (!fs.existsSync(root)) {
    throw new Error(`Target directory does not exist: ${root}`);
  }

  if (!fs.statSync(root).isDirectory()) {
    throw new Error(`Target path is not a directory: ${root}`);
  }

  const packagePath = path.join(root, 'package.json');

  if (!fs.existsSync(packagePath)) {
    throw new Error(`package.json not found in ${root}`);
  }

  const pkg = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
  const required = ['test', 'lint', 'typecheck'];
  const scripts = pkg.scripts || {};

  const report = {
    ok: true,
    repository: root,
    timestamp: new Date().toISOString(),
    checks: {},
    suppressionCount: scan(root).length,
    limitations: [
      'Deleted-test detection requires a recorded pre-fix test baseline.',
      'New-suppression detection requires a recorded pre-fix suppression baseline.',
      'SonarQube Cloud quality gate has not been checked by this local verifier.'
    ]
  };

  for (const name of required) {
    if (!scripts[name]) {
      report.checks[name] = {
        status: 'missing',
        message: `npm script "${name}" is not defined`
      };

      report.ok = false;
      continue;
    }

    try {
      execFileSync('npm', ['run', name], {
        cwd: root,
        stdio: 'inherit',
        timeout: 120000
      });

      report.checks[name] = {
        status: 'passed'
      };
    } catch (error) {
      report.checks[name] = {
        status: 'failed',
        message: error.message
      };

      report.ok = false;
    }
  }

  return report;
}
