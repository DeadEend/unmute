
import { getState } from './state.js';

const PRIORITY_ORDER = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3
};

export function getNextTask(targetPath = process.cwd()) {
  const state = getState(targetPath);

  const pendingTasks = state.tasks
    .filter(task => task.status === 'pending')
    .sort((a, b) => {
      const priorityA =
        PRIORITY_ORDER[a.priority] ?? PRIORITY_ORDER.medium;

      const priorityB =
        PRIORITY_ORDER[b.priority] ?? PRIORITY_ORDER.medium;

      return priorityA - priorityB ||
        (a.createdAt || '').localeCompare(b.createdAt || '');
    });

  return pendingTasks[0] || null;
}

export function getPendingTasks(targetPath = process.cwd()) {
  const state = getState(targetPath);

  return state.tasks
    .filter(task => task.status === 'pending')
    .sort((a, b) => {
      const priorityA =
        PRIORITY_ORDER[a.priority] ?? PRIORITY_ORDER.medium;

      const priorityB =
        PRIORITY_ORDER[b.priority] ?? PRIORITY_ORDER.medium;

      return priorityA - priorityB ||
        (a.createdAt || '').localeCompare(b.createdAt || '');
    });
}

export function canRetryTask(task, maxAttempts = 3) {
  if (!task || task.status === 'completed') {
    return false;
  }

  return (task.attempts || 0) < maxAttempts;
}

