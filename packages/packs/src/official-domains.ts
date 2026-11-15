// Hosts allowed as an official `source.url` in release mode (pack-sources.md).
// Each entry names the fact in docs/facts.json that records why the host is official.

export interface DomainEntry {
  readonly host: string;
  readonly reason: string;
}

export const OFFICIAL_DOMAINS: readonly DomainEntry[] = [
  { host: 'pib.gov.in', reason: 'F1: Government of India press information bureau' },
  { host: 'rbi.org.in', reason: 'F5: Reserve Bank of India, regulator of banks in India' },
  {
    host: 'telemanas.mohfw.gov.in',
    reason: 'F6: Tele-MANAS, Ministry of Health and Family Welfare',
  },
  { host: 'sancharsaathi.gov.in', reason: 'F9: Sanchar Saathi, Department of Telecommunications' },
  { host: 'npci.org.in', reason: 'F11: National Payments Corporation of India, UPI operator' },
  { host: 'consumer.ftc.gov', reason: 'F13: US Federal Trade Commission consumer site' },
  { host: 'psr.org.uk', reason: 'F15: UK Payment Systems Regulator' },
  { host: 'consumerfinance.gov', reason: 'F16: US Consumer Financial Protection Bureau' },
  { host: 'reportfraud.police.uk', reason: 'F38: UK police fraud reporting service' },
  { host: 'ecfr.gov', reason: 'F40: US Electronic Code of Federal Regulations' },
  { host: 'ic3.gov', reason: 'F41: US FBI Internet Crime Complaint Center' },
];

/** Industry bodies. Allowed only as `secondary` links, never as a primary source. */
export const INDUSTRY_DOMAINS: readonly DomainEntry[] = [
  { host: 'stopscamsuk.org.uk', reason: 'F10, F39: Stop Scams UK, industry body' },
  { host: 'takefive-stopfraud.org.uk', reason: 'F14: Take Five, UK Finance campaign' },
];
