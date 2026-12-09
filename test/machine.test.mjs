// End-to-end tests: boots the emulated Sorcerer headless and drives it from
// the keyboard. Media (ROM packs, tapes, disks) are taken from the sibling
// js-sorcerer-ui-3/public folder; tests needing them are skipped if absent.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  createSorcerer, screenText, runMs, type, runUntil, mediaPath, haveMedia,
  ExidyArrayTape, ExidyArrayDisk,
} from './harness.mjs';

const BASIC_ROM = ['rom-packs', 'Exidy Standard Basic Ver 1.0 (1978).ROM'];
const media = (...p) => new Uint8Array(readFileSync(mediaPath(...p)));

async function bootMonitor() {
  const s = await createSorcerer();
  s.keyboard.pressKey('SHIFT LOCK'); // monitor commands must be upper case
  assert.ok(runUntil(s, '>', 3000), 'monitor prompt');
  return s;
}

async function bootCpm(disks) {
  const s = await bootMonitor();
  const ds = await s.obtainDiskSystem();
  disks.forEach((d, unit) => ds.insertDisk(d, unit));
  type(s, 'GO BC00\r');
  assert.ok(runUntil(s, 'A>', 30000), 'CP/M prompt\n' + screenText(s));
  return s;
}

test('boots to the monitor', async () => {
  const s = await createSorcerer();
  assert.ok(runUntil(s, 'EXIDY STANDARD MONITOR', 3000));
  assert.match(screenText(s), /THE TOP OF RAM IS BBFF HEX/);
});

test('unknown key ids are ignored', async () => {
  const s = await createSorcerer();
  assert.doesNotThrow(() => s.keyboard.pressKey('NO SUCH KEY'));
  assert.doesNotThrow(() => s.keyboard.releaseKey('NO SUCH KEY'));
  s.keyboard.pressKey('A');
  assert.ok(s.keyboard.isKeyPressed('A'));
  s.keyboard.releaseAll();
  assert.ok(!s.keyboard.isKeyPressed('A'));
});

test('runs BASIC from the ROM pack', { skip: !haveMedia(...BASIC_ROM) }, async () => {
  const s = await createSorcerer();
  s.loadRomFromArray(media(...BASIC_ROM));
  s.reset();
  assert.ok(runUntil(s, 'READY', 3000));
  type(s, 'PRINT 6*7\r');
  assert.ok(runUntil(s, /\n 42\s*\nREADY/, 2000), screenText(s));
  s.ejectRom();
  s.reset();
  assert.ok(runUntil(s, 'EXIDY STANDARD MONITOR', 3000), 'monitor after ejecting ROM pack');
});

test('loads a program from tape', { skip: !haveMedia('tapes', 'chomp.tape') }, async () => {
  const s = await bootMonitor();
  const tape = new ExidyArrayTape(media('tapes', 'chomp.tape'));
  (await s.obtainTapeSystem()).getUnit(0).tape = tape;
  type(s, 'LO\r');
  assert.ok(runUntil(s, /LOADING -[^]*CHOMP[^]*\n>/, 90000), screenText(s));
  assert.equal(tape.position, tape.length);
});

test('saves to tape and loads it back', async () => {
  const s = await bootMonitor();
  // Put a recognisable pattern in memory
  s.getMem(0x1000, 0x100).fill(0x5A);
  const blank = new ExidyArrayTape();
  const unit = (await s.obtainTapeSystem()).getUnit(0);
  unit.tape = blank;
  type(s, 'SA TEST 1000 10FF\r');
  assert.ok(runUntil(s, /SA TEST[^]*\n>/, 30000), screenText(s));
  assert.ok(blank.length > 256, `tape has ${blank.length} bytes`);

  // Clear the memory and load the tape back
  s.getMem(0x1000, 0x100).fill(0);
  blank.rewind();
  type(s, 'LO TEST\r');
  assert.ok(runUntil(s, /LO TEST[^]*TEST[^]*\n>/, 30000), screenText(s));
  assert.ok(s.getMem(0x1000, 0x100).every(b => b === 0x5A), 'memory restored from tape');
});

test('reset stops the tape motor', async () => {
  const s = await bootMonitor();
  const unit = (await s.obtainTapeSystem()).getUnit(0);
  const events = [];
  unit.motorListener = on => events.push(on);
  unit.tape = new ExidyArrayTape();
  type(s, 'SA X 1000 1FFF\r');
  runMs(s, 200);
  assert.ok(unit.motorOn);
  s.reset();
  assert.ok(!unit.motorOn);
  assert.deepEqual(events, [true, false]);
});

test('boots CP/M from disk and lists a directory', {
  skip: !haveMedia('disks', 'bootable.dsk') || !haveMedia('disks', 'utils.dsk'),
}, async () => {
  const s = await bootCpm([
    new ExidyArrayDisk(media('disks', 'bootable.dsk')),
    new ExidyArrayDisk(media('disks', 'utils.dsk')),
  ]);
  const driveB = (await s.obtainDiskSystem()).getDiskDrive(1);
  const reads = driveB.readCount;
  type(s, 'DIR B:\r');
  assert.ok(runUntil(s, /B: SYSGEN +COM/, 10000), screenText(s));
  assert.ok(driveB.readCount > reads, 'reads are counted');
});

test('writes to disk', { skip: !haveMedia('disks', 'bootable.dsk') }, async () => {
  const image = media('disks', 'bootable.dsk');
  let s = await bootCpm([new ExidyArrayDisk(image)]);
  type(s, 'SAVE 4 HELLO.COM\r');
  runMs(s, 3000);

  // Cold boot another machine from the written image
  s = await bootCpm([new ExidyArrayDisk(image)]);
  type(s, 'DIR\r');
  assert.ok(runUntil(s, /A: HELLO +COM/, 10000), screenText(s));
});

test('run and stop do not leave timers running', async () => {
  const s = await createSorcerer();
  for (let i = 0; i < 3; ++i) {
    s.run();
    s.run();
    await new Promise(r => setTimeout(r, 30));
    s.stop();
  }
  assert.ok(!s.running);
  // If a timer were still running, the CPU would keep executing
  let executed = 0;
  const run = s.runCycles.bind(s);
  s.runCycles = (c) => { executed += c; return run(c); };
  await new Promise(r => setTimeout(r, 50));
  assert.equal(executed, 0);
});

test('governed speed is close to 4MHz', async () => {
  const s = await createSorcerer();
  let cycles = 0;
  const run = s.runCycles.bind(s);
  s.runCycles = (c) => { const n = run(c); cycles += n; return n; };
  s.run();
  const t0 = performance.now();
  await new Promise(r => setTimeout(r, 500));
  s.stop();
  const mhz = cycles / ((performance.now() - t0) * 1000);
  assert.ok(mhz > 3.0 && mhz < 4.5, `ran at ${mhz.toFixed(2)}MHz`);
});

test('generates sound samples from the parallel port', async () => {
  const s = await createSorcerer();
  let samples = 0;
  const levels = new Set();
  s.audioOutput = {
    sampleRate: 44100,
    write(block) { samples += block.length; block.forEach(v => levels.add(v)); },
  };
  s.runCycles(400000); // 100ms
  s.run(); s.stop(); // flushes nothing extra while stopped
  assert.ok(Math.abs(samples - 4410) < 900, `${samples} samples`);
  assert.ok([...levels].every(v => v >= -1 && v <= 1));
  s.audioOutput = null;
  assert.doesNotThrow(() => s.runCycles(10000));
});

test('snapshots save and load', { skip: !haveMedia('snaps', 'galx.snp') }, async () => {
  const snap = media('snaps', 'galx.snp');
  let s = await createSorcerer();
  s.loadSnpFromArray(snap);
  // Saving straight after loading gives back the same file
  assert.deepEqual(s.saveSnpToArray(), snap);

  // A saved running machine restores into a fresh one
  runMs(s, 500);
  const saved = s.saveSnpToArray();
  const screen = screenText(s);
  const t = await createSorcerer();
  t.loadSnpFromArray(saved);
  assert.equal(screenText(t), screen);
  runMs(s, 200);
  runMs(t, 200);
  assert.deepEqual(t.saveSnpToArray(), s.saveSnpToArray());
});
