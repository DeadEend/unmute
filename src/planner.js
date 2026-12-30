import crypto from 'node:crypto';

export function generateTasks(findings) {
  return [...findings]
    .sort((a, b) =>
      (a.file || '').localeCompare(b.file || '') ||
      Number(a.line || 0) - Number(b.line || 0) ||
      (a.type || '').localeCompare(b.type || '')
    )
    .map((finding) => ({
      ...finding,
      id: crypto.createHash('sha256')
        .update(`${finding.file}:${finding.line}:${finding.type}:${finding.matched || ''}`)
        .digest('hex')
        .slice(0, 16),
      status: 'pending',
      attempts: 0,
      createdAt: new Date().toISOString()
    }));
}
