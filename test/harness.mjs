// Helpers for running the emulator headless under Node.
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
export const ROOT = join(here, '..');
// Disks, tapes and ROM packs live in the UI project (js-sorcerer-ui-3/public)
export const MEDIA = join(ROOT, '..', 'js-sorcerer-ui-3', 'public');

// Just enough of the DOM for the emulator to draw into canvases
function fakeCanvas() {
  const ctx = { fillStyle: '', fillRect() {}, drawImage() {} };
  return {
    width: 0, height: 0,
    getContext: () => ctx,
    addEventListener() {},
  };
}
globalThis.document ??= { createElement: () => fakeCanvas() };

const { ExidySorcerer, ExidyArrayTape, ExidyArrayDisk } = await import('../dist/index.js');
export { ExidyArrayTape, ExidyArrayDisk };

export const mediaPath = (...p) => join(MEDIA, ...p);
export const haveMedia = (...p) => existsSync(mediaPath(...p));

const fileSystem = {
  read(url) {
    const path = url.startsWith('roms/') ? join(ROOT, 'assets', url) : join(MEDIA, url);
    return Promise.resolve(new Uint8Array(readFileSync(path)));
  },
};

export async function createSorcerer() {
  const sorcerer = new ExidySorcerer(fileSystem);
  await sorcerer.whenReady();
  return sorcerer;
}

/** The 64 x 30 character screen as an array of strings. */
export function screenLines(sorcerer) {
  const mem = sorcerer.getMem(0xF080, 64 * 30);
  const lines = [];
  for (let row = 0; row < 30; ++row) {
    let s = '';
    for (let col = 0; col < 64; ++col) {
      const c = mem[row * 64 + col];
      s += c >= 0x20 && c < 0x7f ? String.fromCharCode(c) : ' ';
    }
    lines.push(s.trimEnd());
  }
  return lines;
}

export const screenText = (sorcerer) => screenLines(sorcerer).join('\n');

export const runMs = (sorcerer, ms) => sorcerer.runCycles(ms * 4000);

const KEYS = {
  ' ': ['SPACE'], '\r': ['ENTER'], '\n': ['ENTER'],
  '"': ['SHIFT', '2'], '+': ['SHIFT', ';'], '*': ['SHIFT', ':'], '=': ['SHIFT', '-'],
  '(': ['SHIFT', '8'], ')': ['SHIFT', '9'], '$': ['SHIFT', '4'],
};

/** Type a string on the Sorcerer keyboard. */
export function type(sorcerer, text) {
  for (const ch of text.toUpperCase()) {
    const keys = KEYS[ch] ?? [ch];
    for (const k of keys) sorcerer.keyboard.pressKey(k);
    runMs(sorcerer, 40);
    for (const k of [...keys].reverse()) sorcerer.keyboard.releaseKey(k);
    runMs(sorcerer, 40);
  }
}

/** Run until the screen contains the text (or regexp), or give up after maxMs. */
export function runUntil(sorcerer, match, maxMs = 20000) {
  const test = typeof match === 'string' ? (s) => s.includes(match) : (s) => match.test(s);
  for (let t = 0; t < maxMs; t += 100) {
    runMs(sorcerer, 100);
    if (test(screenText(sorcerer))) return true;
  }
  return false;
}
