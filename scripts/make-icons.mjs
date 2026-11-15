// Writes placeholder PNG icons for the Web Shell manifest (foundation R13.7) using node:zlib only.
// Ink background with a Flame disc; the maskable icon keeps the disc inside the 80% safe zone.
// Real art comes with the ui-kit spec.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { deflateSync } from 'node:zlib';

const INK = [0x0e, 0x10, 0x21];
const FLAME = [0xf2, 0xb8, 0x4b];

/** @type {number[]} */
const CRC_TABLE = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE.push(c >>> 0);
}

/**
 * @param {Buffer} buf
 * @returns {number}
 */
function crc32(buf) {
  let c = 0xffffffff;
  for (const byte of buf) c = (CRC_TABLE[(c ^ byte) & 0xff] ?? 0) ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/**
 * @param {string} type
 * @param {Buffer} data
 * @returns {Buffer}
 */
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

/**
 * RGB PNG of a Flame disc on Ink.
 * @param {number} size
 * @param {number} radiusRatio disc radius as a share of the size
 * @returns {Buffer}
 */
export function iconPng(size, radiusRatio) {
  const row = 1 + size * 3;
  const raw = Buffer.alloc(row * size);
  const c = (size - 1) / 2;
  const r2 = (size * radiusRatio) ** 2;
  for (let y = 0; y < size; y++) {
    raw[y * row] = 0; // filter: none
    for (let x = 0; x < size; x++) {
      const [red, green, blue] = (x - c) ** 2 + (y - c) ** 2 <= r2 ? FLAME : INK;
      const i = y * row + 1 + x * 3;
      raw[i] = red ?? 0;
      raw[i + 1] = green ?? 0;
      raw[i + 2] = blue ?? 0;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type: RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

export const ICONS = Object.freeze([
  { file: 'icon-192.png', size: 192, radius: 0.36 },
  { file: 'icon-512.png', size: 512, radius: 0.36 },
  { file: 'icon-512-maskable.png', size: 512, radius: 0.28 },
]);

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const outDir = join(
    dirname(fileURLToPath(import.meta.url)),
    '..',
    'apps',
    'web',
    'public',
    'icons',
  );
  mkdirSync(outDir, { recursive: true });
  for (const icon of ICONS) writeFileSync(join(outDir, icon.file), iconPng(icon.size, icon.radius));
  process.stdout.write(`icons written: ${ICONS.map((i) => i.file).join(', ')}\n`);
}
