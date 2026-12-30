import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SELF_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..'
);

const DEFAULT_EXCLUDE = new Set([
  'node_modules',
  '.git',
  'dist',
  'build',
  'coverage',
  '.omega',
  '.unmute',
  '.next',
  '.nuxt',
  '.turbo',
  '.cache',
  'vendor'
]);

const RULES = [
  { type: 'nosonar', pattern: /NOSONAR/i },
  {
    type: 'eslint-disable',
    pattern: /eslint-disable(?:-line|-next-line)?/i
  },
  { type: 'ts-ignore', pattern: /@ts-ignore\b/ },
  { type: 'ts-expect-error', pattern: /@ts-expect-error\b/ },
  {
    type: 'skipped-test',
    pattern: /\b(?:it|test|describe|suite|specify)\.skip\b|\bx(?:it|test|describe|suite|specify)\s*\(/i
  }
];

export function scan(rootPath = '.', options = {}) {
  const root = path.resolve(rootPath);

  if (!fs.existsSync(root) || !fs.statSync(root).isDirectory()) {
    throw new Error(`Scan path is not a directory: ${root}`);
  }

  const excludedDirectories = new Set([
    ...DEFAULT_EXCLUDE,
    ...(options.excludeDirectories || [])
  ]);

  const excludedFiles = new Set(options.excludeFiles || []);

  if (root === SELF_ROOT) {
    excludedFiles.add('src/scanner.js');
    excludedFiles.add('test/scanner.test.js');
  }

  const results = [];

  function walk(dir) {
    for (const entry of fs.readdirSync(dir, {
      withFileTypes: true
    })) {
      if (entry.isDirectory() && excludedDirectories.has(entry.name)) {
        continue;
      }

      const fullPath = path.join(dir, entry.name);

      if (entry.isDirectory()) {
        walk(fullPath);
        continue;
      }

      if (!entry.isFile() || !/\.[cm]?[jt]sx?$/i.test(entry.name)) {
        continue;
      }

      const relativePath = path.relative(root, fullPath)
        .split(path.sep)
        .join('/');

      if (excludedFiles.has(relativePath)) {
        continue;
      }

      const lines = fs.readFileSync(fullPath, 'utf8').split(/\r?\n/);

      lines.forEach((line, index) => {
        for (const rule of RULES) {
          if (rule.pattern.test(line)) {
            results.push({
              file: relativePath,
              line: index + 1,
              type: rule.type,
              matched: line.trim()
            });
          }
        }
      });
    }
  }

  walk(root);

  return results.sort((a, b) =>
    a.file.localeCompare(b.file) ||
    a.line - b.line
  );
}
