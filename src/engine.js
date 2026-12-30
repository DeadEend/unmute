import { getNextTask, canRetryTask } from './queue.js';
import { moveTask } from './state.js';

export function startNextTask(targetPath = process.cwd()) {
  const task = getNextTask(targetPath);

  if (!task) {
    return {
      started: false,
      reason: 'No pending tasks available'
    };
  }

  if (!canRetryTask(task)) {
    return {
      started: false,
      reason: 'Task has reached its retry limit',
      task
    };
  }

  const moved = moveTask(
    task.id,
    'in_progress',
    null,
    targetPath
  );

  if (!moved) {
    throw new Error(`Could not start task: ${task.id}`);
  }

  return {
    started: true,
    task: {
      ...task,
      status: 'in_progress',
      attempts: (task.attempts || 0) + 1
    }
  };
}
