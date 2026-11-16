// judge-board R1.1, R1.2 (task 1.1): only "/judge" and "/judge/" open the judge board. Pure.
export function isJudgePath(pathname: string): boolean {
  return pathname === '/judge' || pathname === '/judge/';
}
