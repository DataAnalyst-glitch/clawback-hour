// golden-hour-ritual R2.3 (task 3.3): the real scheduler for runExtraction. The only place a timer is started.
import type { Scheduler } from './extraction-port';

export const browserScheduler: Scheduler = {
  after(ms, fn) {
    const id = setTimeout(fn, ms);
    return () => {
      clearTimeout(id);
    };
  },
};
