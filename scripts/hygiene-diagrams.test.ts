import { describe, expect, test } from 'vitest';
import { checkDiagrams } from './hygiene.mjs';

const FENCE = '```';
const mermaid = (body: string): string => `${FENCE}mermaid\n${body}\n${FENCE}`;

const context = mermaid('C4Context\n  title System context\n  Person(user, "Person")');
const container = mermaid('C4Container\n  title Containers\n  Container(web, "Web Shell")');
const component = mermaid('C4Component\n  title Core components\n  Component(core, "Reducer")');
const flow = mermaid('flowchart LR\n  Device[Device storage] --> Reducer[Reducer]');

const architecture = (blocks: readonly string[]): string =>
  ['# Architecture', '', ...blocks.flatMap((b) => [b, ''])].join('\n');

const FULL_ARCH = architecture([context, container, component, flow]);
const FULL_README = [
  '# Clawback Hour',
  mermaid('C4Context\n  title Context'),
  mermaid('C4Container\n  title Containers'),
  mermaid('flowchart LR\n  Device --> Core'),
  'See [the diagrams](docs/ARCHITECTURE.md) for all of them.',
].join('\n\n');

describe('hygiene: architecture diagrams', () => {
  test('foundation R16.6: a full valid pair has no problems', () => {
    expect(checkDiagrams(FULL_ARCH, FULL_README)).toEqual([]);
  });

  test.each([
    ['C4Context', [container, component, flow]],
    ['C4Container', [context, component, flow]],
    ['C4Component', [context, container, flow]],
  ] as const)('foundation R16.6: a missing %s block gives one problem', (word, blocks) => {
    const problems = checkDiagrams(architecture(blocks), FULL_README);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatch(/^GATE-DIAGRAM /);
    expect(problems[0]).toContain(word);
  });

  test('foundation R16.6: a missing flowchart block gives one problem naming it', () => {
    const problems = checkDiagrams(architecture([context, container, component]), FULL_README);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatch(/^GATE-DIAGRAM /);
    expect(problems[0]).toContain('flowchart');
  });

  test('foundation R16.6: a flowchart block that never mentions Device does not count', () => {
    const noDevice = mermaid('flowchart LR\n  Browser --> Reducer');
    const problems = checkDiagrams(
      architecture([context, container, component, noDevice]),
      FULL_README,
    );
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatch(/^GATE-DIAGRAM /);
    expect(problems[0]).toMatch(/flowchart|Device/);
  });

  test('foundation R16.6: a missing architecture file fails', () => {
    const problems = checkDiagrams(null, FULL_README);
    expect(problems.length).toBeGreaterThanOrEqual(1);
    for (const p of problems) expect(p).toMatch(/^GATE-DIAGRAM /);
  });

  test('foundation R16.6: a README with two diagrams fails', () => {
    const readme = [
      mermaid('C4Context\n  title Context'),
      mermaid('flowchart LR\n  Device --> Core'),
      'Link: docs/ARCHITECTURE.md',
    ].join('\n\n');
    const problems = checkDiagrams(FULL_ARCH, readme);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatch(/^GATE-DIAGRAM /);
    expect(problems[0]).toMatch(/README|mermaid|three|3/);
  });

  test('foundation R16.6: a README with three diagrams of the wrong kinds fails, naming each missing kind', () => {
    const readme = [
      mermaid('flowchart LR\n  Device --> Core'),
      mermaid('flowchart LR\n  Device --> Packs'),
      mermaid('flowchart LR\n  Device --> Web'),
      'Link: docs/ARCHITECTURE.md',
    ].join('\n\n');
    const problems = checkDiagrams(FULL_ARCH, readme);
    expect(problems).toHaveLength(2);
    for (const p of problems) expect(p).toMatch(/^GATE-DIAGRAM README\.md: /);
    expect(problems.join('\n')).toContain('C4Context');
    expect(problems.join('\n')).toContain('C4Container');
  });

  test('foundation R16.6: a README flowchart that never mentions Device does not count', () => {
    const readme = FULL_README.replace(
      'flowchart LR\n  Device --> Core',
      'flowchart LR\n  A --> B',
    );
    const problems = checkDiagrams(FULL_ARCH, readme);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatch(/^GATE-DIAGRAM README\.md: /);
    expect(problems[0]).toMatch(/flowchart|Device/);
  });

  test('foundation R16.6: a README keyword only in prose or a non-mermaid fence does not count', () => {
    const readme = [
      'We describe C4Context in words only.',
      `${FENCE}text\nC4Container\n${FENCE}`,
      mermaid('flowchart LR\n  Device --> Core'),
      mermaid('flowchart LR\n  Device --> Packs'),
      mermaid('flowchart LR\n  Device --> Web'),
      'Link: docs/ARCHITECTURE.md',
    ].join('\n\n');
    const problems = checkDiagrams(FULL_ARCH, readme);
    expect(problems).toHaveLength(2);
  });

  test('foundation R16.6: a README without the link to docs/ARCHITECTURE.md fails', () => {
    const readme = FULL_README.replace('docs/ARCHITECTURE.md', 'docs/OTHER.md');
    const problems = checkDiagrams(FULL_ARCH, readme);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatch(/^GATE-DIAGRAM /);
    expect(problems[0]).toContain('ARCHITECTURE.md');
  });

  test('foundation R16.6: a missing README fails', () => {
    const problems = checkDiagrams(FULL_ARCH, null);
    expect(problems.length).toBeGreaterThanOrEqual(1);
    for (const p of problems) expect(p).toMatch(/^GATE-DIAGRAM /);
  });

  test('foundation R16.6: a keyword only in prose does not count as a diagram', () => {
    const prose = [
      '# Architecture',
      'We describe C4Context and C4Container in words, not in a diagram.',
      container,
      component,
      flow,
    ].join('\n\n');
    const problems = checkDiagrams(prose, FULL_README);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('C4Context');
  });

  test('foundation R16.6: a keyword inside a non-mermaid fence does not count', () => {
    const plain = `${FENCE}text\nC4Context\n${FENCE}`;
    const problems = checkDiagrams(architecture([plain, container, component, flow]), FULL_README);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('C4Context');
  });

  test('foundation R16.6: removing one of three README diagrams gives one problem', () => {
    const three = FULL_README.replace(/```mermaid[\s\S]*?```/, '');
    expect(checkDiagrams(FULL_ARCH, three)).toHaveLength(1);
  });
});
