// Session schedules for the away measurement (report item 8): play minutes, then hours with the game closed.
import type { SessionBlock } from './simulate';

/** 8 min play · 2 h away · 8 min play · 8 h away, cycled for three days. */
export const COMMUTER: readonly SessionBlock[] = [
  { playMinutes: 8, awayHours: 2 },
  { playMinutes: 8, awayHours: 8 },
];
/** 10 min play · 24 h away, cycled for seven days. */
export const ONCE_A_DAY: readonly SessionBlock[] = [{ playMinutes: 10, awayHours: 24 }];
/** The closing-the-game check: 1 min play every 2 h. */
export const MINUTE_EVERY_2H: readonly SessionBlock[] = [{ playMinutes: 1, awayHours: 2 }];
export const SCHEDULES = { commuter: COMMUTER, 'once-a-day': ONCE_A_DAY, 'minute-every-2h': MINUTE_EVERY_2H };
