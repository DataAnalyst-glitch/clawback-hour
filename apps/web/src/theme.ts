// ui-calm-polish R1.1, R1.4 (task 3.1): the calm light theme is the default; only the judge board keeps the night theme. Pure.
import { isJudgePath } from './judge/judge-route';

export type Theme = 'light' | 'night';

export function themeFor(pathname: string): Theme {
  return isJudgePath(pathname) ? 'night' : 'light';
}
