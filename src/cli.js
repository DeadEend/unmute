import fs from 'node:fs';
import path from 'node:path';
import {
  getState, setState, resetInProgress
} from './state.js';
import { scan } from './scanner.js';
import { generateTasks } from './planner.js';
import { verify } from './verifier.js';

const ROOT = process.cwd();
const RUNS_DIR = path.join(ROOT, 'runs');

function logEvent(event, details = {}) {
  fs.mkdirSync(RUNS_DIR, { recursive: true });
  fs.appendFileSync(
    path.join(RUNS_DIR, 'events.jsonl'),
    JSON.stringify({
      timestamp: new Date().toISOString(),
      event,
      ...details
    }) + '\n'
  );
}

function main() {
  const command = process.argv[2];
  const target = path.resolve(process.argv[3] || ROOT);

  const recovery = resetInProgress();
  if (recovery.recovered) {
    logEvent('recovery', { recovered: recovery.recovered });
  }

  if (['scan', 'plan'].includes(command) &&
      (!fs.existsSync(target) || !fs.statSync(target).isDirectory())) {
    throw new Error(`Target directory does not exist: ${target}`);
  }

  switch (command) {
    case 'scan': {
      const findings = scan(target);
      logEvent('scan', { target, findings: findings.length });
      console.log(JSON.stringify(findings, null, 2));
      break;
    }

    case 'plan': {
      const findings = scan(target);
      const oldTasks = getState().tasks;
      const previous = new Map(oldTasks.map(task => [task.id, task]));
      const tasks = generateTasks(findings).map(task => {
        const old = previous.get(task.id);
        return old ? { ...task, ...old } : task;
      });

      setState(tasks);
      logEvent('plan', { target, total: tasks.length });
      console.log(JSON.stringify({
        target,
        total: tasks.length,
        pending: tasks.filter(t => t.status === 'pending').length,
        completed: tasks.filter(t => t.status === 'completed').length,
        tasks
      }, null, 2));
      break;
    }

    case 'status': {
      const tasks = getState().tasks;
      const summary = {
        total: tasks.length,
        pending: tasks.filter(t => t.status === 'pending').length,
        inProgress: tasks.filter(t => t.status === 'in_progress').length,
        completed: tasks.filter(t => t.status === 'completed').length,
        failed: tasks.filter(t => t.status === 'failed').length
      };
      logEvent('status', summary);
      console.log(JSON.stringify(summary, null, 2));
      break;
    }

    case 'verify': {
      const result = verify();
      logEvent('verify', { result });
      console.log(JSON.stringify(result, null, 2));
      if (!result.ok) process.exitCode = 1;
      break;
    }

    default:
      console.log('Unmute commands: scan [directory] | plan [directory] | status | verify');
      process.exitCode = command ? 1 : 0;
  }
}

try {
  main();
} catch (error) {
  console.error(`Unmute error: ${error.message}`);
  process.exitCode = 1;
}
