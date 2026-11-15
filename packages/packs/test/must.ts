// Test helper: an array element or lookup that the test knows exists.
// With noUncheckedIndexedAccess an element may be undefined; the test fails with a clear message instead of a
// TypeError later (the repo bans the non-null assertion operator).
export function must<T>(value: T | undefined): T {
  if (value === undefined) throw new Error('test fixture: expected a value that is not undefined');
  return value;
}
