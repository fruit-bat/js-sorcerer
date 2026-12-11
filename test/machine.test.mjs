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

test('drive motor (activity light) turns off when the drive has been idle', async () => {
  const s = await createSorcerer();
  const ds = await s.obtainDiskSystem();
  const drive = ds.getDiskDrive(0);
  drive.insert(new ExidyArrayDisk(new Uint8Array(270 * 16 * 77)));
  const events = [];
  drive.motorListener = on => events.push(on);
  ds.writeByte(0xBE00, 0x20); // select drive A
  assert.ok(drive.motorOn);
  for (let i = 0; i < 1601; i++) ds.tick(); // no accesses for longer than the activity time
  assert.ok(!drive.motorOn);
  assert.deepEqual(events, [true, false]);
});

// Each 270 byte sector ends with a checksum of bytes 1 to 268 (add with carry);
// CP/M reports BAD SECTOR when it does not match
function badSectors(disk) {
  const bad = [];
  for (let start = 0; start < disk.length; start += 270) {
    let sum = 0, carry = 0;
    for (let i = start + 1; i < start + 269; i++) {
      sum += disk[i] + carry;
      carry = sum >> 8;
      sum &= 0xff;
    }
    if (sum !== disk[start + 269]) bad.push(start / 270);
  }
  return bad;
}

test('disk images have valid sector checksums', {
  skip: !haveMedia('disks', 'bootable.dsk'),
}, () => {
  for (const name of ['blank', 'bootable', 'utils', 'programs']) {
    if (!haveMedia('disks', `${name}.dsk`)) continue;
    assert.deepEqual(badSectors(media('disks', `${name}.dsk`)), [], `${name}.dsk bad sectors`);
  }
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

test('a snapshot taken during a disk read restores into a fresh machine', {
  skip: !haveMedia('disks', 'bootable.dsk') || !haveMedia('disks', 'programs.dsk'),
}, async () => {
  const disks = () => [
    new ExidyArrayDisk(media('disks', 'bootable.dsk')),
    new ExidyArrayDisk(media('disks', 'bootable.dsk')),
    new ExidyArrayDisk(media('disks', 'programs.dsk')),
  ];
  const s = await bootCpm(disks());
  type(s, 'C:DDT C:EXBASIC.COM\r');
  runMs(s, 400); // part way through reading the file
  const snap = s.saveSnpToArray();

  // Without the disk state the CPU waited forever for a sector from a stopped drive
  const t = await bootMonitor();
  const ds = await t.obtainDiskSystem();
  disks().forEach((d, unit) => ds.insertDisk(d, unit));
  t.loadSnpFromArray(snap);
  assert.ok(ds.getDiskDrive(2).motorOn, 'drive C is running again');
  assert.ok(runUntil(t, /NEXT\s+PC\s*\n\s*6000/, 30000), screenText(t));
});

test('a snapshot taken half way through writing a sector restores with a copy of the disk', {
  skip: !haveMedia('disks', 'bootable.dsk') || !haveMedia('disks', 'blank.dsk'),
}, async () => {
  const target = media('disks', 'blank.dsk');
  const s = await bootCpm([new ExidyArrayDisk(media('disks', 'bootable.dsk')), new ExidyArrayDisk(target)]);
  const tpa = s.memorySystem.getMem(0x100, 0x1000);
  tpa.forEach((_, i) => { tpa[i] = (i * 7 + 3) & 0xff; });
  const pattern = tpa.slice();
  const disk = (await s.obtainDiskSystem()).getDiskDrive(1).disk;
  let written = 0;
  const write = disk.write.bind(disk);
  disk.write = (...args) => { written++; return write(...args); };
  type(s, 'SAVE 16 B:TEST.COM\r');
  while (written < 270 * 5 + 100) runMs(s, 1); // part way through the sixth sector

  // Restore the snapshot, with the disk as it was at that moment, into a fresh machine
  const snap = s.saveSnpToArray();
  const copy = target.slice();
  const t = await bootMonitor();
  const ds = await t.obtainDiskSystem();
  ds.insertDisk(new ExidyArrayDisk(media('disks', 'bootable.dsk')), 0);
  ds.insertDisk(new ExidyArrayDisk(copy), 1);
  t.loadSnpFromArray(snap);
  assert.ok(runUntil(t, /SAVE 16 B:TEST\.COM\s*\n+A>/, 30000), screenText(t));
  assert.doesNotMatch(screenText(t), /ERR|CANNOT/);

  // Every sector is intact and the whole file is on the disk
  assert.deepEqual(badSectors(copy), []);
  const sectors = new Set();
  for (let start = 0; start < copy.length; start += 270) {
    sectors.add(Buffer.from(copy.subarray(start + 13, start + 269)).toString('hex'));
  }
  for (let block = 0; block < pattern.length; block += 256) {
    const data = Buffer.from(pattern.subarray(block, block + 256)).toString('hex');
    assert.ok(sectors.has(data), `block ${block / 256} of the file is on the disk`);
  }
});

test('snapshots save and load', { skip: !haveMedia('snaps', 'galx.snp') }, async () => {
  const snap = media('snaps', 'galx.snp');
  let s = await createSorcerer();
  s.loadSnpFromArray(snap);
  // Saving straight after loading gives back the same file, followed by our disk state
  const again = s.saveSnpToArray();
  assert.deepEqual(again.subarray(0, snap.length), snap);
  assert.match(new TextDecoder().decode(again.subarray(snap.length)), /^EXIDY-DISK-STATE-1\n\{/);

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

test('only snapshots are taken for snapshots', { skip: !haveMedia('snaps', 'galx.snp') || !haveMedia('disks', 'blank.dsk') }, async () => {
  const s = await createSorcerer();
  const isSnapshot = s.constructor.isSnapshot;
  assert.ok(isSnapshot(media('snaps', 'galx.snp')));
  assert.ok(isSnapshot(s.saveSnpToArray()));
  // A disk image dropped on the screen must not be loaded into memory
  assert.ok(!isSnapshot(media('disks', 'blank.dsk')));
  assert.ok(!isSnapshot(new Uint8Array(100)));
  assert.throws(() => s.loadSnpFromArray(new Uint8Array(100)), /at least/);
});
