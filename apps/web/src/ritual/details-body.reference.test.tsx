// ui-calm-polish task 1.6 (R6.1, R6.6, R8.x): the reference format message on the merged details screen.
// While the message shows, the reference input has aria-invalid="true" and aria-describedby pointing at the message.
// The message is announced once when it appears and is not announced when it disappears.
// Expected RED until task 3.x: the message, the keys and the announcer call do not exist yet.
// No DOM library exists here, so the real component runs inside the stand-in renderer (mini-render.testkit).
import { getPack } from '@clawback/packs';
import { createElement } from 'react';
import { expect, test, vi } from 'vitest';
import { CATALOGS } from '../i18n/catalogs';
import { createTranslator } from '../i18n/translate';
import { DetailsBody } from './details-body';
import { allText, findAll, MiniRoot, textOf, type HostNode } from './mini-render.testkit';
import type { Details } from './details';
import type { ScreenProps } from './screen-props';

const announce = vi.hoisted(() => vi.fn<(text: string) => void>());

vi.mock('react', async (importOriginal) => {
  const kit = await import('./mini-render.testkit');
  return kit.withMiniHooks(await importOriginal<typeof import('react')>());
});
vi.mock('../a11y/announcer', () => ({ useAnnounce: () => announce }));

const pack = getPack('IN');
if (!pack.ok) throw new Error('IN pack must load for these tests');
const inPack = pack.value;
const t = createTranslator(CATALOGS, 'en');
const MESSAGE = `${t('ritual.reference.format', { digits: 12 })} ${t('ritual.reference.check', { digits: 12 })}`;

function detailsWith(reference: string): Details {
  return {
    paymentMode: { value: 'upi', status: 'confirmed' },
    reference: { value: reference, status: 'edited' },
  };
}

function mount(state: { details: Details }): MiniRoot {
  const root = new MiniRoot(() =>
    createElement(DetailsBody, {
      t,
      locale: 'en',
      pack: inPack,
      view: { details: state.details } as unknown as ScreenProps['view'],
      send: () => undefined,
    }),
  );
  root.mount();
  return root;
}

function referenceInput(root: MiniRoot): HostNode {
  const found = findAll(root.tree, (n) => n.tag === 'input' && n.props['id'] === 'field-reference');
  if (found.length !== 1) throw new Error('expected one reference input');
  return found[0] as HostNode;
}

test('ui-calm-polish R6.1 R6.6: a short UTR shows the message and the input points at it', () => {
  announce.mockClear();
  const root = mount({ details: detailsWith('12345') });
  expect(allText(root)).toContain(MESSAGE);
  const input = referenceInput(root);
  const invalidProp = input.props['aria-invalid'];
  expect(invalidProp === true || invalidProp === 'true').toBe(true);
  const describedByProp = input.props['aria-describedby'];
  const describedBy = typeof describedByProp === 'string' ? describedByProp : '';
  expect(describedBy.length).toBeGreaterThan(0);
  const target = findAll(root.tree, (n) => n.props['id'] === describedBy.split(' ')[0]);
  expect(target).toHaveLength(1);
  expect(textOf(target[0] as HostNode)).toBe(MESSAGE);
});

test('ui-calm-polish R6.6: the message is announced once when it appears, and not when it disappears', () => {
  announce.mockClear();
  const state = { details: detailsWith('') };
  const root = mount(state);
  expect(allText(root)).not.toContain(MESSAGE);
  expect(announce).not.toHaveBeenCalled();

  state.details = detailsWith('12345');
  root.invalidate();
  expect(allText(root)).toContain(MESSAGE);
  expect(announce).toHaveBeenCalledTimes(1);
  expect(announce).toHaveBeenLastCalledWith(MESSAGE);

  // Same text on the next render: no second announcement.
  state.details = detailsWith('123456');
  root.invalidate();
  expect(announce).toHaveBeenCalledTimes(1);

  state.details = detailsWith('123456789012');
  root.invalidate();
  expect(allText(root)).not.toContain(MESSAGE);
  expect(announce).toHaveBeenCalledTimes(1);
  const input = referenceInput(root);
  const invalidProp = input.props['aria-invalid'];
  expect(invalidProp === true || invalidProp === 'true').toBe(false);
  const describedByProp = input.props['aria-describedby'];
  expect(typeof describedByProp === 'string' ? describedByProp : '').not.toContain(
    'field-reference-hint',
  );
});
