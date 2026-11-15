/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-argument, @typescript-eslint/restrict-template-expressions, @typescript-eslint/no-unnecessary-type-conversion --
   This tool reads exported chat JSON whose shape is not fixed; fields are probed defensively. */
// Turns Kiro "Export Chat" zips into redacted Markdown transcripts (D93b).
// Plain ESM, no dependencies. Raw zips stay in docs/evidence/transcripts/raw/ (git-ignored).
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateRawSync } from 'node:zlib';

// ---------- redaction ----------

/**
 * Ordered rules. Each replaces the match (or the part after a keyword) and counts hits.
 * @type {{re: RegExp, to: (...groups: any[]) => string}[]}
 */
const RULES = [
  // Windows user paths: C:\Users\<name> -> C:\Users\USER (also with forward or doubled slashes)
  {
    re: /([A-Za-z]:(?:\\\\|\\|\/)Users(?:\\\\|\\|\/))(?!USER(?:\\|\/|$))[^\\/\s"'<>|:*?]+/gi,
    to: (_m, prefix) => `${prefix}USER`,
  },
  // Anything after password / secret / api_key (value up to end of line or closing quote)
  {
    re: /((?<![A-Za-z])(?:password|passwd|secret|api[_-]?key)(?![A-Za-z])["']?\s*[:=]?\s*["']?)[^\r\n"']+/gi,
    to: (_m, head) => `${head}[REDACTED]`,
  },
  { re: /github_pat_[A-Za-z0-9_]{10,}/g, to: () => '[REDACTED-TOKEN]' },
  { re: /\bghp_[A-Za-z0-9]{10,}/g, to: () => '[REDACTED-TOKEN]' },
  { re: /\bsk-[A-Za-z0-9_-]{8,}/g, to: () => '[REDACTED-TOKEN]' },
  { re: /\bAKIA[0-9A-Z]{12,}/g, to: () => '[REDACTED-TOKEN]' },
  { re: /\bxox[abprs]-[A-Za-z0-9-]{8,}/g, to: () => '[REDACTED-TOKEN]' },
  { re: /\bBearer\s+[A-Za-z0-9._~+/=-]{8,}/gi, to: () => 'Bearer [REDACTED-TOKEN]' },
  { re: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, to: () => '[REDACTED-EMAIL]' },
  // Long hex strings (32+ chars), e.g. keys and SHA-256 digests
  { re: /\b[0-9a-fA-F]{32,}\b/g, to: () => '[REDACTED-HEX]' },
  // UTR / transaction reference: keyword, then a 12-22 character code (safety.md rule 1)
  {
    re: /(\b(?:utr|transaction\s+reference|txn\s+ref(?:erence)?)\b(?:\s+(?:number|no\.?))?\s*[:#-]?\s*)[A-Z0-9]{12,22}\b/gi,
    to: (_m, head) => `${head}[REDACTED-UTR]`,
  },
  // UPI ids: handle@provider (the email rule above already took handle@domain.tld)
  { re: /\b[A-Za-z0-9][A-Za-z0-9._-]*@[A-Za-z][A-Za-z0-9]{2,}\b/g, to: () => '[REDACTED-UPI]' },
  // Phone numbers: India (+91 / 0 / bare 10 digits), US (+1, parentheses, dashes), UK (+44 / 0)
  { re: /(?<!\d)(?:\+91[\s-]?|0)?[6-9]\d{4}[\s-]?\d{5}(?!\d)/g, to: () => '[REDACTED-PHONE]' },
  {
    re: /(?<![\d(])(?:\+1[\s.-]?)?\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}(?!\d)/g,
    to: () => '[REDACTED-PHONE]',
  },
  { re: /\+44[\s-]?\(?0?\)?\d{3,4}[\s-]?\d{3}[\s-]?\d{3,4}(?!\d)/g, to: () => '[REDACTED-PHONE]' },
  { re: /(?<!\d)0\d{4}[\s-]?\d{6}(?!\d)/g, to: () => '[REDACTED-PHONE]' },
  // Account or card-like numbers: 9+ digits in a row, or groups of four
  {
    re: /(?<!\d)(?:\d{9,}|\d{4}(?:[ -]\d{4}){2,}(?:[ -]\d{1,4})?)(?!\d)/g,
    to: () => '[REDACTED-NUMBER]',
  },
  // Any run of 9 or more decimal digits of any script (Telugu, Hindi, Arabic-Indic, fullwidth and so on),
  // also when groups are split by spaces, dots, dashes or parentheses (at most 3 separator characters).
  {
    re: /(?<!\p{Nd})[+(]{0,2}\p{Nd}(?:[\s.\-()]{0,3}\p{Nd}){8,}(?!\p{Nd})/gu,
    to: () => '[REDACTED-NUMBER]',
  },
  // PAN (5 letters, 4 digits, 1 letter) and IFSC (4 letters, 0, 6 characters); word boundaries
  { re: /\b[A-Za-z]{5}\d{4}[A-Za-z]\b/g, to: () => '[REDACTED-PAN]' },
  { re: /\b[A-Za-z]{4}0[A-Za-z0-9]{6}\b/g, to: () => '[REDACTED-IFSC]' },
];

/**
 * Fixed error code for the CLI. Never derived from the error or any input text.
 * @param {unknown} _e
 * @returns {string}
 */
export function errorCode(_e) {
  return 'E-TRANSCRIPT-PARSE';
}

/**
 * @param {string} text
 * @param {{count: number}} counter
 * @returns {string}
 */
export function redact(text, counter) {
  let out = String(text);
  for (const rule of RULES) {
    out = out.replace(rule.re, (...args) => {
      counter.count += 1;
      return rule.to(...args);
    });
  }
  return out;
}

// ---------- minimal zip reader (store + deflate) ----------

/**
 * Largest size one unpacked zip entry may have: 64 MiB. A Kiro chat export is a few MB at most, so this
 * leaves room and still stops a zip bomb (a tiny file that unpacks to gigabytes) from filling memory.
 */
export const MAX_ENTRY_BYTES = 64 * 1024 * 1024;

/**
 * @param {Buffer} buf
 * @param {number} [maxEntryBytes] limit for one unpacked entry; the default is MAX_ENTRY_BYTES
 * @returns {Map<string, Buffer>} entry name -> file bytes
 */
export function readZip(buf, maxEntryBytes = MAX_ENTRY_BYTES) {
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i -= 1) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error('E-ZIP-INVALID: not a zip file');
  const total = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  const files = new Map();
  for (let n = 0; n < total; n += 1) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error('E-ZIP-INVALID: bad central directory');
    const method = buf.readUInt16LE(p + 10);
    const compSize = buf.readUInt32LE(p + 20);
    const nameLen = buf.readUInt16LE(p + 28);
    const extraLen = buf.readUInt16LE(p + 30);
    const commentLen = buf.readUInt16LE(p + 32);
    const localOffset = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nameLen);
    p += 46 + nameLen + extraLen + commentLen;
    if (name.endsWith('/')) continue;
    const lhName = buf.readUInt16LE(localOffset + 26);
    const lhExtra = buf.readUInt16LE(localOffset + 28);
    const start = localOffset + 30 + lhName + lhExtra;
    const data = buf.subarray(start, start + compSize);
    if (method === 0) {
      if (data.length > maxEntryBytes)
        throw new Error('E-ZIP-TOO-LARGE: entry over the size limit');
      files.set(name, Buffer.from(data));
    } else if (method === 8) {
      /** @type {Buffer} */
      let inflated;
      try {
        inflated = inflateRawSync(data, { maxOutputLength: maxEntryBytes });
      } catch (e) {
        // zlib throws RangeError ERR_BUFFER_TOO_LARGE past the limit; any other failure is a bad zip.
        const tooLarge = e instanceof RangeError;
        throw new Error(
          tooLarge
            ? 'E-ZIP-TOO-LARGE: entry over the size limit'
            : 'E-ZIP-INVALID: entry could not be unpacked',
          { cause: e },
        );
      }
      files.set(name, inflated);
    } else throw new Error(`E-ZIP-UNSUPPORTED: compression method ${String(method)}`);
  }
  return files;
}

// ---------- formatting ----------

/**
 * @param {unknown} s
 * @param {number} [max]
 * @returns {string}
 */
const oneLine = (s, max = 160) => {
  const flat = String(s).replace(/\s+/g, ' ').trim();
  return flat.length > max ? `${flat.slice(0, max)}…` : flat;
};

/**
 * @param {any} v exported chat value of unknown shape
 * @returns {string}
 */
const toText = (v) => {
  if (v == null) return '';
  if (typeof v === 'string') return v;
  if (Array.isArray(v)) return v.map(toText).filter(Boolean).join('\n');
  if (typeof v === 'object') {
    if (typeof v.text === 'string') return v.text;
    if (v.content !== undefined) return toText(v.content);
    // Never dump raw JSON of image, document or other non-text blocks; name only a safe type label.
    const type =
      typeof v.type === 'string' && /^[A-Za-z0-9_./-]{1,32}$/.test(v.type) ? v.type : 'unknown';
    return `[non-text block: ${type}]`;
  }
  return String(v);
};

/**
 * @param {any} obj
 * @param {string[]} keys
 * @returns {any}
 */
const pick = (obj, keys) => {
  for (const k of keys) if (obj && obj[k] != null && obj[k] !== '') return obj[k];
  return undefined;
};

/**
 * Renders one message into Markdown lines (unredacted; caller redacts).
 * @param {any} msg
 * @param {number} index
 * @param {{count: number}} [counter]
 * @returns {string}
 */
export function renderMessage(msg, index, counter = { count: 0 }) {
  const role = String(pick(msg, ['role', 'type', 'sender']) ?? 'unknown');
  const lines = [`### ${String(index + 1)}. ${role}`];
  const ts = pick(msg, ['timestamp', 'createdAt', 'time']);
  if (ts !== undefined) lines.push(`_${String(ts)}_`);
  const content = pick(msg, ['content', 'text', 'message']);
  const blocks = Array.isArray(content) ? content : [content];
  const textParts = [];
  const toolLines = [];
  for (const b of blocks) {
    if (b && typeof b === 'object') {
      const kind = String(b.type ?? '');
      if (kind === 'tool_use' || kind === 'toolUse' || b.toolUse) {
        const t = b.toolUse ?? b;
        const input = t.input ?? t.arguments;
        toolLines.push(
          `- Tool: \`${String(t.name ?? t.toolName ?? 'unknown')}\`${
            input ? ` — ${oneLine(redact(JSON.stringify(input), counter), 120)}` : ''
          }`,
        );
        continue;
      }
      if (kind === 'tool_result' || kind === 'toolResult' || b.toolResult) {
        const t = b.toolResult ?? b;
        toolLines.push(
          `- Result: ${oneLine(redact(toText(t.content ?? t.output ?? t.result), counter), 160)}`,
        );
        continue;
      }
    }
    const t = toText(b);
    if (t) textParts.push(t);
  }
  const calls = msg.toolCalls ?? msg.tool_calls;
  if (Array.isArray(calls)) {
    for (const c of calls) {
      const name = c?.name ?? c?.function?.name ?? 'unknown';
      toolLines.push(`- Tool: \`${String(name)}\``);
    }
  }
  const toolName = pick(msg, ['toolName', 'tool']);
  if (toolName !== undefined && toolLines.length === 0) {
    toolLines.push(`- Tool: \`${toText(toolName)}\``);
  }
  const output = pick(msg, ['toolResult', 'result', 'output']);
  if (output !== undefined && !toolLines.some((l) => l.startsWith('- Result'))) {
    toolLines.push(`- Result: ${oneLine(redact(toText(output), counter), 160)}`);
  }
  if (textParts.length) lines.push('', textParts.join('\n\n'));
  if (toolLines.length) lines.push('', ...toolLines);
  return lines.join('\n');
}

/** @param {unknown} s */
const slugify = (s) =>
  String(s)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50) || 'session';

/**
 * Builds the redacted Markdown for one zip.
 * @param {Buffer} zipBuf
 * @param {string} fallbackName
 * @returns {{fileName: string, markdown: string, redactions: number, messages: number}}
 */
export function buildTranscript(zipBuf, fallbackName) {
  const files = readZip(zipBuf);
  const sessionKey = [...files.keys()].find((k) => /(^|\/)session\.json$/.test(k));
  const messagesKey = [...files.keys()].find((k) => /(^|\/)messages\.jsonl$/.test(k));
  if (!sessionKey || !messagesKey) throw new Error('E-ZIP-MISSING: session.json or messages.jsonl');
  const sessionBuf = files.get(sessionKey);
  const messagesBuf = files.get(messagesKey);
  if (!sessionBuf || !messagesBuf) throw new Error('E-ZIP-MISSING: session.json or messages.jsonl');
  const session = JSON.parse(sessionBuf.toString('utf8'));
  const messages = messagesBuf
    .toString('utf8')
    .split(/\r?\n/)
    .filter((l) => l.trim())
    .map((l) => JSON.parse(l));

  const counter = { count: 0 };
  const name = String(pick(session, ['name', 'title', 'sessionName']) ?? fallbackName);
  const model = String(pick(session, ['model', 'modelId', 'modelName']) ?? 'unknown');
  const created = pick(session, ['createdAt', 'created', 'startTime', 'startedAt', 'timestamp']);
  const updated = pick(session, ['updatedAt', 'updated', 'endTime', 'lastModified']);
  const parsed = created !== undefined ? new Date(created) : null;
  const date =
    parsed && !Number.isNaN(parsed.getTime()) ? parsed.toISOString().slice(0, 10) : 'undated';

  const safeName = redact(name, counter);
  const head = [
    `# Session: ${safeName}`,
    '',
    `- Model: ${redact(model, counter)}`,
    `- Created: ${created !== undefined ? redact(String(created), counter) : 'unknown'}`,
    `- Updated: ${updated !== undefined ? redact(String(updated), counter) : 'unknown'}`,
    `- Messages: ${String(messages.length)}`,
    '- Redacted transcript (D93b). Tool results are one-line summaries.',
    '',
    '---',
    '',
  ];
  const body = messages.map((m, i) => redact(renderMessage(m, i, counter), counter));
  return {
    fileName: `${date}-${slugify(safeName)}.md`,
    markdown: `${head.join('\n')}${body.join('\n\n')}\n`,
    redactions: counter.count,
    messages: messages.length,
  };
}

// ---------- CLI ----------

function main() {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const rawDir = join(root, 'docs', 'evidence', 'transcripts', 'raw');
  const outDir = join(root, 'docs', 'evidence', 'transcripts');
  if (!existsSync(rawDir)) {
    console.error('E-NO-RAW-DIR: docs/evidence/transcripts/raw/ not found.');
    process.exitCode = 1;
    return;
  }
  const zips = readdirSync(rawDir).filter((f) => f.toLowerCase().endsWith('.zip'));
  if (zips.length === 0) {
    console.log('No zip files in docs/evidence/transcripts/raw/. Nothing to do.');
    return;
  }
  mkdirSync(outDir, { recursive: true });
  for (const zip of zips) {
    try {
      const r = buildTranscript(readFileSync(join(rawDir, zip)), zip.replace(/\.zip$/i, ''));
      writeFileSync(join(outDir, r.fileName), r.markdown, 'utf8');
      console.log(
        `${r.fileName}: written, ${String(r.redactions)} redactions, ${String(r.messages)} messages`,
      );
    } catch (e) {
      // Report a fixed error code only; never print file content or the zip name.
      console.error(`transcript failed, ${errorCode(e)}`);
      process.exitCode = 1;
    }
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
