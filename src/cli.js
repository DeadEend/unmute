
import fs from 'node:fs';
import path from 'node:path';

import {
  getState,
  setState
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

function validateTarget(target) {
  if (!fs.existsSync(target)) {
    throw new Error(`Target directory does not exist: ${target}`);
  }

  if (!fs.statSync(target).isDirectory()) {
    throw new Error(`Target path is not a directory: ${target}`);
  }
}

function main() {
  const command = process.argv[2];
  const target = path.resolve(process.argv[3] || ROOT);

  switch (command) {
    case 'scan': {
      validateTarget(target);

      const findings = scan(target);

      logEvent('scan', {
        target,
        findings: findings.length
      });

      console.log(JSON.stringify(findings, null, 2));
      break;
    }

    case 'plan': {
      validateTarget(target);

      const findings = scan(target);
      const oldTasks = getState(target).tasks;

      const previous = new Map(
        oldTasks.map(task => [task.id, task])
      );

      const tasks = generateTasks(findings).map(task => {
        const old = previous.get(task.id);
        return old ? { ...task, ...old } : task;
      });

      setState(tasks, target);

      logEvent('plan', {
        target,
        total: tasks.length
      });

      console.log(JSON.stringify({
        target,
        total: tasks.length,
        pending: tasks.filter(
          task => task.status === 'pending'
        ).length,
        completed: tasks.filter(
          task => task.status === 'completed'
        ).length,
        failed: tasks.filter(
          task => task.status === 'failed'
        ).length,
        tasks
      }, null, 2));

      break;
    }

    case 'status': {
      validateTarget(target);

      const state = getState(target);
      const tasks = state.tasks;

      const summary = {
        repository: state.repositoryPath,
        repositoryId: state.repositoryId,
        total: tasks.length,
        pending: tasks.filter(
          task => task.status === 'pending'
        ).length,
        inProgress: tasks.filter(
          task => task.status === 'in_progress'
        ).length,
        completed: tasks.filter(
          task => task.status === 'completed'
        ).length,
        failed: tasks.filter(
          task => task.status === 'failed'
        ).length
      };

      logEvent('status', summary);
      console.log(JSON.stringify(summary, null, 2));
      break;
    }

    case 'verify': {
      validateTarget(target);

      const result = verify(target);

      logEvent('verify', {
        target,
        result
      });

      console.log(JSON.stringify(result, null, 2));

      if (!result.ok) {
        process.exitCode = 1;
      }

      break;
    }

    default:
      console.log(
        'Unmute commands: scan [directory] | plan [directory] | status [directory] | verify [directory]'
      );

      process.exitCode = command ? 1 : 0;
  }
}

try {
  main();
} catch (error) {
  console.error(`Unmute error: ${error.message}`);
  process.exitCode = 1;
}
