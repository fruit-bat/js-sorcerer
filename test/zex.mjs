// Runs the ZEXDOC / ZEXALL Z80 instruction exercisers against the CPU core.
//
//   node test/zex.mjs [path/to/zexdoc.com ...]
//
// The .com files are not distributed with this project. By default the script
// looks for them in test/zex/. A minimal CP/M environment is provided: BDOS
// functions 2 (print char) and 9 (print string) are implemented by a small
// Z80 stub that writes characters to I/O port 1; a jump to 0x0000 (warm boot)
// writes to port 2, which ends the run.
import { readFileSync, existsSync } from 'node:fs';
import { ExidyZ80 } from '../dist/ExidyZ80.js';

const BDOS_STUB = 0xFE00;

function runCom(path) {
  const mem = new Uint8Array(0x10000);
  mem.set(readFileSync(path), 0x100);

  // 0x0000: OUT (2),A  - warm boot, signals the end of the run
  mem.set([0xD3, 0x02], 0x0000);
  // 0x0005: JP BDOS_STUB (the word at 0x0006 is also used as the top of the TPA)
  mem.set([0xC3, BDOS_STUB & 0xFF, BDOS_STUB >> 8], 0x0005);
  mem.set([
    0x79,             // LD A,C
    0xFE, 0x02,       // CP 2
    0x20, 0x04,       // JR NZ,+4
    0x7B,             // LD A,E
    0xD3, 0x01,       // OUT (1),A
    0xC9,             // RET
    0xFE, 0x09,       // CP 9
    0xC0,             // RET NZ
    0x1A,             // loop: LD A,(DE)
    0xFE, 0x24,       // CP '$'
    0xC8,             // RET Z
    0xD3, 0x01,       // OUT (1),A
    0x13,             // INC DE
    0x18, 0xF7,       // JR loop
  ], BDOS_STUB);

  let done = false;
  let line = '';
  let errors = 0;
  const memory = {
    readByte: (a) => mem[a],
    writeByte: (a, d) => { mem[a] = d; },
  };
  const input = { readByte: () => 0xFF };
  const output = {
    writeByte: (port, data) => {
      switch (port & 0xFF) {
        case 1: {
          const ch = String.fromCharCode(data);
          if (ch === '\n') {
            if (/ERROR/.test(line)) errors++;
            if (line.trim()) console.log(line.replace(/\r/g, ''));
            line = '';
          } else {
            line += ch;
          }
          break;
        }
        case 2: done = true; break;
      }
    },
  };

  const cpu = new ExidyZ80(memory, input, output);
  cpu.reset(0x0100);
  const state = cpu.getState();
  state.sp = 0xF000;
  cpu.setState(state);

  const t0 = Date.now();
  let cycles = 0;
  while (!done) {
    for (let i = 0; i < 100000; ++i) cycles += cpu.executeInstruction();
  }
  if (line.trim()) console.log(line);
  const secs = (Date.now() - t0) / 1000;
  console.log(`${path}: ${errors} error(s), ${cycles} T-states in ${secs.toFixed(1)}s`);
  return errors;
}

const defaults = ['test/zex/zexdoc.com', 'test/zex/zexall.com'].filter(existsSync);
const files = process.argv.length > 2 ? process.argv.slice(2) : defaults;
if (files.length === 0) {
  console.error('No exerciser binaries found; pass paths to zexdoc.com / zexall.com');
  process.exit(2);
}
let total = 0;
for (const f of files) total += runCom(f);
process.exit(total === 0 ? 0 : 1);
