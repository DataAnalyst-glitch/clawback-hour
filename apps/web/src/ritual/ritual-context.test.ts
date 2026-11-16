// golden-hour-ritual task 3.3 support (R1.1, R1.3): the context built from the first ready pack.
import { expect, test } from 'vitest';
import { buildContext } from './ritual-context';

test('golden-hour-ritual R1.1: the context uses the ready IN pack, with its helpline and steps', () => {
  const context = buildContext();
  expect(context.ok).toBe(true);
  if (!context.ok) return;
  expect(context.value.init.country).toBe('IN');
  expect(context.value.init.packVersion).toBe(context.value.pack.meta.version);
  expect(context.value.init.config.helpline.number).toBe('1930');
  expect(context.value.init.config.steps.map((s) => s.id)).toEqual(
    context.value.pack.steps.map((s) => s.id),
  );
  expect(context.value.init.formats).toEqual(context.value.pack.refFormats);
});

test('golden-hour-ritual R1.1: building twice gives equal contexts', () => {
  expect(buildContext()).toEqual(buildContext());
});
