import {
  getState,
  setState,
  addTask,
  moveTask,
  resetInProgress
} from './state.js';

import {
  getNextTask,
  getPendingTasks,
  canRetryTask
} from './queue.js';

import {
  startNextTask
} from './engine.js';

export default {
  getState,
  setState,
  addTask,
  moveTask,
  resetInProgress,
  getNextTask,
  getPendingTasks,
  canRetryTask,
  startNextTask
};

export {
  getState,
  setState,
  addTask,
  moveTask,
  resetInProgress,
  getNextTask,
  getPendingTasks,
  canRetryTask,
  startNextTask
};
