import fs from 'node:fs';
import path from 'node:path';

const EXCLUDE = new Set([
  'node_modules', '.git', 'dist', 'coverage', '.omega'
]);

const RULES = [
  { type: 'nosonar', pattern: /NOSONAR/i },
  { type: 'eslint-disable', pattern: /eslint-disable(?:-line|-next-line)?/i },
  { type: 'ts-ignore', pattern: /@ts-ignore\b/ },
  { type: 'ts-expect-error', pattern: /@ts-expect-error\b/ },
  {
    type: 'skipped-test',
    pattern: /\b(?:it|test|describe)\.skip\b|\bx(?:it|test)\s*\(/i
  }
];

export function scan(rootPath = '.') {
  const root = path.resolve(rootPath);
  const results = [];

  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory() && EXCLUDE.has(entry.name)) continue;

      const fullPath = path.join(dir, entry.name);

      if (entry.isDirectory()) {
        walk(fullPath);
        continue;
      }

      if (!/\.[cm]?[jt]sx?$/i.test(entry.name)) continue;

      const relativePath = path.relative(root, fullPath).split(path.sep).join('/');
      if (
        relativePath === 'src/scanner.js' ||
        relativePath === 'test/scanner.test.js'
      ) continue;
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

  if (!fs.existsSync(root) || !fs.statSync(root).isDirectory()) {
    throw new Error(`Scan path is not a directory: ${root}`);
  }

  walk(root);
  return results.sort((a, b) =>
    a.file.localeCompare(b.file) || a.line - b.line
  );
}
