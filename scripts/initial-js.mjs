// Initial JS files from a Vite manifest (foundation R17.2): each entry chunk plus the chunks it
// imports statically, each once. Dynamic imports are never followed. Pure: no file access.

/**
 * @typedef {object} ManifestChunk
 * @property {string} file
 * @property {boolean} [isEntry]
 * @property {boolean} [isDynamicEntry]
 * @property {readonly string[]} [imports]
 * @property {readonly string[]} [dynamicImports]
 */

/**
 * @param {Readonly<Record<string, ManifestChunk>>} manifest
 * @returns {string[]} file paths relative to the build folder, in first-seen order
 */
export function listInitialJs(manifest) {
  /** @type {string[]} */
  const files = [];
  const seen = new Set();
  /** @param {string} key */
  const visit = (key) => {
    if (seen.has(key)) return;
    seen.add(key);
    const chunk = manifest[key];
    if (chunk === undefined)
      throw new Error(`GATE-BUDGET: manifest names a missing chunk "${key}"`);
    if (!files.includes(chunk.file)) files.push(chunk.file);
    for (const next of chunk.imports ?? []) visit(next);
  };
  for (const [key, chunk] of Object.entries(manifest)) {
    if (chunk.isEntry === true && chunk.isDynamicEntry !== true) visit(key);
  }
  return files;
}
