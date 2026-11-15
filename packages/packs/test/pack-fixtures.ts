// Shared fixture for packs tests (country-packs 4.1, 4.3, 4.5).
// Built from the design ("Pack schema", "Validation rules"), not from any validator code.
// Fictional, neutral text only. No digits in any message; no run of 13 or more digits anywhere.

import type { Pack } from '../src/pack-types';

/** 2026-11-20T00:00:00Z in epoch milliseconds, written as a literal (digit groups split by underscores). */
export const RELEASE_NOW = 1_795_132_800_000;

/**
 * An exact deep copy. A JSON round trip would turn -0 into 0, NaN into null and drop undefined,
 * so a snapshot or a mutated copy would differ from what the test generated (D105, factory-line gate 2).
 */
export function cloneJson<T>(v: T): T {
  return structuredClone(v);
}

const HELPLINE_SOURCE = {
  url: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2226441',
  asOf: '2026-02-11',
} as const;

const BANK_SOURCE = {
  url: 'https://www.rbi.org.in/',
  asOf: '2026-11-13',
} as const;

/** A schema-v1 pack that passes build mode. Returns a fresh object on every call. */
export function validPack(): Pack {
  return {
    meta: {
      schemaVersion: 1,
      country: 'IN',
      version: '1.0.0-test',
      status: 'ready',
      lastVerified: '2026-11-13',
      locales: ['en', 'te'],
      helplineContact: 'helpline-main',
      utcOffsetMinutes: 330,
    },
    steps: [
      {
        id: 'call-helpline',
        titleKey: 'step.call-helpline.title',
        critical: true,
        requires: [],
        contactRef: 'helpline-main',
        source: { ...HELPLINE_SOURCE },
      },
      {
        id: 'tell-bank',
        titleKey: 'step.tell-bank.title',
        critical: true,
        requires: ['call-helpline'],
        source: { ...BANK_SOURCE },
      },
      {
        id: 'file-report',
        titleKey: 'step.file-report.title',
        critical: false,
        requires: ['call-helpline', 'tell-bank'],
        source: { ...HELPLINE_SOURCE },
      },
    ],
    contacts: [
      {
        id: 'helpline-main',
        name: 'National helpline',
        value: '1930',
        type: 'phone',
        purposeKey: 'contact.helpline-main.purpose',
        source: { ...HELPLINE_SOURCE },
      },
      {
        id: 'report-portal',
        name: 'Reporting portal',
        value: 'https://www.pib.gov.in/',
        type: 'url',
        purposeKey: 'contact.report-portal.purpose',
        source: { ...HELPLINE_SOURCE },
      },
    ],
    deadlines: [
      {
        id: 'bank-window',
        rule: { workingDays: 3 },
        anchor: 'bank-notice',
        messageKey: 'deadline.bank-window.message',
        source: { ...BANK_SOURCE },
      },
      {
        id: 'report-soon',
        rule: 'asap',
        anchor: 'incident',
        messageKey: 'deadline.report-soon.message',
        source: { ...HELPLINE_SOURCE },
      },
    ],
    holidays: { dates: [] },
    refFormats: [
      { mode: 'upi', label: 'UPI reference', pattern: '^[0-9]{12}$', minLen: 12, maxLen: 12 },
    ],
    scamScripts: [
      {
        id: 'sample-trick',
        redFlags: {
          en: ['Someone asks you to keep it secret.', 'Someone asks you to act right away.'],
          te: ['ఎవరో దీన్ని రహస్యంగా ఉంచమని అడుగుతున్నారు.', 'ఎవరో వెంటనే చేయమని అడుగుతున్నారు.'],
        },
        factCardKey: 'fact.sample-trick.card',
        source: { ...HELPLINE_SOURCE },
      },
    ],
    packetFields: [
      { portalField: 'Incident date', caseField: 'incidentDate' },
      { portalField: 'Reference number', caseField: 'reference' },
    ],
    packetFieldsSource: { asOf: '2026-11-13', status: 'needs-official-url' },
    messages: {
      en: {
        'step.call-helpline.title': 'Call the helpline',
        'step.tell-bank.title': 'Tell your bank',
        'step.file-report.title': 'Prepare your report',
        'contact.helpline-main.purpose': 'You can call {value} to report what happened.',
        'contact.report-portal.purpose': 'You can open {value} to read the official page.',
        'deadline.bank-window.message': 'Your bank may set a limit of {count} working days.',
        'deadline.report-soon.message': 'Reporting as soon as you can helps.',
        'fact.sample-trick.card': 'This trick relies on secrecy and speed.',
      },
      te: {
        'step.call-helpline.title': 'హెల్ప్‌లైన్‌కు ఫోన్ చేయండి',
        'step.tell-bank.title': 'మీ బ్యాంకుకు చెప్పండి',
        'step.file-report.title': 'మీ ఫిర్యాదును సిద్ధం చేయండి',
        'contact.helpline-main.purpose': 'జరిగినది చెప్పడానికి మీరు {value} కు ఫోన్ చేయవచ్చు.',
        'contact.report-portal.purpose': 'అధికారిక పేజీ చదవడానికి మీరు {value} తెరవవచ్చు.',
        'deadline.bank-window.message': 'మీ బ్యాంకు {count} పని దినాల పరిమితి పెట్టవచ్చు.',
        'deadline.report-soon.message': 'వీలైనంత త్వరగా ఫిర్యాదు చేయడం సహాయపడుతుంది.',
        'fact.sample-trick.card': 'ఈ మోసం రహస్యం మరియు వేగంపై ఆధారపడుతుంది.',
      },
    },
  };
}

/** validPack() made to pass release mode at RELEASE_NOW. */
export function releaseReadyPack(): Pack {
  const base = validPack();
  return {
    ...base,
    meta: { ...base.meta, status: 'ready', version: '1.0.0', lastVerified: '2026-11-13' },
    packetFieldsSource: {
      url: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2226441',
      asOf: '2026-11-13',
    },
  };
}
