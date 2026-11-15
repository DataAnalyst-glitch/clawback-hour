import { err, ok, validateMachineConfig, type MachineConfig, type Result } from '@clawback/core';
import type { Pack, PackIssue } from './pack-types';

const META5: PackIssue = { code: 'GATE-PACK', rule: 'PACK-META-5', path: 'meta.helplineContact' };
const fail = (): Result<MachineConfig, readonly PackIssue[]> => err([META5]);

export function toMachineConfig(pack: Pack): Result<MachineConfig, readonly PackIssue[]> {
  if (pack.meta.status !== 'ready') return fail();
  const ref = pack.meta.helplineContact;
  if (typeof ref !== 'string') return fail();
  const contact = pack.contacts.find((c) => c.id === ref);
  if (contact === undefined || contact.type !== 'phone') return fail();
  const url = contact.source.url;
  if (typeof url !== 'string' || !url.startsWith('https://')) return fail();

  const config = {
    steps: pack.steps.map((s) => ({ id: s.id, critical: s.critical, requires: [...s.requires] })),
    helpline: {
      label: contact.name,
      number: contact.value,
      sourceUrl: url,
      asOf: contact.source.asOf,
    },
  };
  const checked = validateMachineConfig(config);
  if (!checked.ok) return fail();
  return ok(checked.value);
}
