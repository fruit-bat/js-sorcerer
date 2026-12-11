'use strict';
import { ExidyZ80 as Z80 } from './ExidyZ80.js';
import DropZone from './DropZone.js';
import MemorySystem from './ExidyMemorySystem.js';
import { IoSystem } from './ExidyIo.js';
import Keyboard from './ExidyKeyboard.js';
import ExidyArrayDisk from './ExidyArrayDisk.js';
import ExidyDiskSystem from './ExidyDiskSystem.js';
import TapeSystem from './ExidyTapeSystem.js';
import ArrayTape from './ExidyArrayTape.js';
import CentronicsSystem from './ExidyCentronicsSystem.js';
// The Sorcerer's Z80 runs at 4MHz
export const CPU_CYCLES_PER_SECOND = 4000000;
// CPU cycles for a sector to pass under the disk head:
//   300rpm, 16 sectors per track, 4MHz CPU
//   (4 * 10^6) / ((300 / 60) * 16) = 50000
const CYCLES_PER_DISK_TICK = 50000;
// A .snp snapshot is a 28 byte CPU header and 64K of memory; ours may add the disk state
const SNP_HEADER_LENGTH = 28;
const SNP_DISK_MAGIC = 'EXIDY-DISK-STATE-1\n';
function readSnpExtension(data) {
    const extension = data.subarray(SNP_HEADER_LENGTH + 0x10000);
    if (extension.length <= SNP_DISK_MAGIC.length)
        return null;
    const text = new TextDecoder().decode(extension);
    if (!text.startsWith(SNP_DISK_MAGIC))
        return null;
    try {
        return JSON.parse(text.substring(SNP_DISK_MAGIC.length));
    }
    catch (e) {
        console.warn('Ignoring unreadable disk state in snapshot', e);
        return null;
    }
}
// How often the emulator gets a slice of time to run
const TIMER_INTERVAL_MS = 5;
// Never try to catch up on more than this much lost time (e.g. after the
// browser tab has been in the background)
const MAX_CATCH_UP_MS = 50;
// When not governed, how long to run for per slice
const UNGOVERNED_SLICE_MS = 12;
/** Latches the last value written to the parallel port, which drives the sound output. */
class ParallelPortLatch {
    constructor() {
        this.value = 0;
    }
    writeByte(address, data) {
        this.value = data;
    }
}
export default class ExidySorcerer {
    readRom(name) {
        return this.filesystem.read('roms/' + name);
    }
    readMonitorRom() {
        return Promise.all([this.readRom('exmo1-1.dat'), this.readRom('exmo1-2.dat')])
            .then(p => {
            const p1 = p[0];
            const p2 = p[1];
            const b = new Uint8Array(p1.length + p2.length);
            b.set(p1, 0);
            b.set(p2, p1.length);
            return b;
        });
    }
    constructor(filesystem) {
        this.diskCycles = 0;
        this.tapeSystem = new TapeSystem();
        this.centronicsSystem = new CentronicsSystem();
        this.parallelPort = new ParallelPortLatch();
        this._keyboard = new Keyboard();
        this._govern = true;
        this._speed = 1;
        this._running = false;
        this._timer = null;
        this._lastTime = 0;
        this._cycleBudget = 0;
        this._audio = null;
        this._audioBuffer = null;
        this._audioIndex = 0;
        this._audioPhase = 0;
        this.filesystem = filesystem;
        this.memorySystem = new MemorySystem();
        this.io = new IoSystem();
        this.io.output.addHandler(0xFE, this._keyboard);
        this.io.input.setHandler(0xFE, this._keyboard);
        this.io.output.addHandler(0xFE, this.tapeSystem.control);
        this.io.output.addHandler(0xFC, this.tapeSystem.dataOutput);
        this.io.input.setHandler(0xFC, this.tapeSystem.dataInput);
        this.io.input.setHandler(0xFD, this.tapeSystem.status);
        this.io.input.setHandler(0xFF, this.centronicsSystem);
        this.io.output.addHandler(0xFF, this.centronicsSystem);
        this.io.output.addHandler(0xFF, this.parallelPort);
        this.cpu = new Z80(this.memorySystem.memory, this.io.input, this.io.output);
        this.ready = Promise.all([
            this.readMonitorRom().then(data => {
                this.memorySystem.loadMonitorRom(data);
            }),
            this.readRom('exchr-1.dat').then(data => {
                this.memorySystem.loadAsciiCharacterRom(data);
            }),
            this.readRom('diskboot.dat').then(data => {
                this.memorySystem.loadDiskSystemRom(data);
            })
        ]).then(() => {
            this.diskSystem = new ExidyDiskSystem(this.memorySystem);
            this.memorySystem.updateCharacters();
            this.memorySystem.updateScreen();
            this.reset();
        });
        this.ready.catch(err => console.error('Exidy Sorcerer failed to start', err));
        new DropZone(this.memorySystem.screenCanvas, (buffer) => {
            const data = new Uint8Array(buffer);
            // Anything else dropped here, such as a disk image, would fill memory with junk
            if (!ExidySorcerer.isSnapshot(data)) {
                console.warn(`Not loaded: a dropped file of ${data.length} bytes is not a .snp snapshot`);
                return;
            }
            this.ready.then(() => this.loadSnpFromArray(data));
        });
    }
    /**
     * Whether data is a .snp snapshot: the header and 64K of memory, followed by
     * nothing or by the disk state that saveSnpToArray adds.
     */
    static isSnapshot(data) {
        const length = SNP_HEADER_LENGTH + 0x10000;
        if (data.length === length)
            return true;
        if (data.length < length + SNP_DISK_MAGIC.length)
            return false;
        const magic = new TextDecoder().decode(data.subarray(length, length + SNP_DISK_MAGIC.length));
        return magic === SNP_DISK_MAGIC;
    }
    /** Resolves once the ROMs have loaded and the machine has been reset. */
    whenReady() {
        return this.ready.then(() => undefined);
    }
    get keyboard() {
        return this._keyboard;
    }
    get screenCanvas() {
        return this.memorySystem.screenCanvas;
    }
    ejectRom() {
        this.memorySystem.ejectRomPack8K();
    }
    loadRomFromArray(data) {
        this.memorySystem.loadRomPack8K(data);
    }
    /**
     * Load a snapshot: the CPU, all 64K of memory and, if the snapshot has it,
     * the disk controller state (see saveSnpToArray).
     */
    loadSnpFromArray(data) {
        if (data.length < SNP_HEADER_LENGTH + 0x10000) {
            throw new Error(`A snapshot is at least ${SNP_HEADER_LENGTH + 0x10000} bytes, not ${data.length}`);
        }
        this.memorySystem.load(data.subarray(0, SNP_HEADER_LENGTH + 0x10000), 0x0000, SNP_HEADER_LENGTH);
        this.memorySystem.updateCharacters();
        this.memorySystem.updateScreen();
        this.cpu.load(data);
        const disks = readSnpExtension(data);
        if (disks && this.diskSystem)
            this.diskSystem.setState(disks);
    }
    /**
     * Snapshot the CPU and all 64K of memory in .snp format, followed by the disk
     * controller state. A snapshot taken in the middle of a disk transfer needs that:
     * the CPU may be waiting for the drive to reach a sector, and would wait forever if
     * the drive were not running. Programs that read .snp files only read the first
     * 28 + 65536 bytes, so they ignore the extra state.
     */
    saveSnpToArray() {
        const header = this.cpu.save();
        const extension = this.diskSystem
            ? new TextEncoder().encode(SNP_DISK_MAGIC + JSON.stringify(this.diskSystem.getState()))
            : new Uint8Array(0);
        const data = new Uint8Array(header.length + 0x10000 + extension.length);
        data.set(header, 0);
        data.set(this.memorySystem.getMem(0, 0x10000), header.length);
        data.set(extension, header.length + 0x10000);
        return data;
    }
    obtainDiskSystem() {
        return this.ready.then(() => {
            return this.diskSystem;
        });
    }
    load(snap) {
        this.ready = this.ready.then(() => {
            return this.filesystem.read('snaps/' + snap).then((data) => {
                this.loadSnpFromArray(data);
            });
        });
    }
    loadRomPack(rom) {
        this.ready = this.ready.then(() => {
            return this.filesystem.read('rom-packs/' + rom).then((data) => {
                this.loadRomFromArray(data);
            });
        });
    }
    loadDisk(unit, file) {
        this.ready = this.ready.then(() => {
            return this.filesystem.read('disks/' + file).then((data) => {
                let disk = new ExidyArrayDisk(data);
                this.diskSystem.insertDisk(disk, unit);
            });
        });
    }
    obtainTapeSystem() {
        return this.ready.then(() => {
            return this.tapeSystem;
        });
    }
    loadTape(unit, file) {
        this.ready = this.ready.then(() => {
            return this.filesystem.read('tapes/' + file).then((data) => {
                this.tapeSystem.units[unit].tape = new ArrayTape(data);
            });
        });
    }
    set centronics(device) {
        this.centronicsSystem.device = device;
    }
    /** When true (the default) the CPU runs at the speed of a real Sorcerer. */
    set govern(govern) {
        this._govern = govern;
        this._cycleBudget = 0;
    }
    get govern() {
        return this._govern;
    }
    /** Speed multiplier used when governed (1 = 4MHz, 2 = 8MHz, ...). */
    set speed(speed) {
        this._speed = speed > 0 ? speed : 1;
        this._cycleBudget = 0;
    }
    get speed() {
        return this._speed;
    }
    /** Where to send sound (generated from the parallel port); null for silence. */
    set audioOutput(audio) {
        this._audio = audio;
        this._audioBuffer = audio ? new Float32Array(Math.ceil(audio.sampleRate / 50)) : null;
        this._audioIndex = 0;
        this._audioPhase = 0;
    }
    get audioOutput() {
        return this._audio;
    }
    get running() {
        return this._running;
    }
    getMem(start, length) {
        return this.memorySystem.getMem(start, length);
    }
    getMemRegions() {
        return this.memorySystem.getRegions();
    }
    /** Equivalent to pressing the reset keys: resets the CPU and peripherals but keeps RAM. */
    reset() {
        this.diskCycles = 0;
        this.tapeSystem.reset();
        if (this.diskSystem)
            this.diskSystem.reset();
        this.parallelPort.value = 0;
        this.cpu.reset(0xE000);
    }
    /**
     * Run the CPU for (at least) the given number of cycles.
     * Returns the number of cycles actually run.
     */
    runCycles(cycles) {
        const cpu = this.cpu;
        const audio = this._audio;
        let c = 0;
        while (c < cycles) {
            const q = cpu.executeInstruction();
            c += q;
            this.diskCycles += q;
            if (this.diskCycles >= CYCLES_PER_DISK_TICK) {
                this.diskCycles -= CYCLES_PER_DISK_TICK;
                this.diskSystem.tick();
            }
            if (audio !== null)
                this.sampleAudio(q);
        }
        return c;
    }
    sampleAudio(cycles) {
        this._audioPhase += cycles * this._audio.sampleRate;
        while (this._audioPhase >= CPU_CYCLES_PER_SECOND) {
            this._audioPhase -= CPU_CYCLES_PER_SECOND;
            this._audioBuffer[this._audioIndex++] = (this.parallelPort.value >> 2) / 32 - 1;
            if (this._audioIndex === this._audioBuffer.length) {
                this.flushAudio();
            }
        }
    }
    flushAudio() {
        if (this._audio !== null && this._audioIndex > 0) {
            this._audio.write(this._audioBuffer.slice(0, this._audioIndex));
        }
        this._audioIndex = 0;
    }
    now() {
        return typeof performance !== 'undefined' ? performance.now() : Date.now();
    }
    slice() {
        const now = this.now();
        const elapsed = Math.min(now - this._lastTime, MAX_CATCH_UP_MS);
        this._lastTime = now;
        if (this._govern) {
            this._cycleBudget += elapsed * this._speed * CPU_CYCLES_PER_SECOND / 1000;
            if (this._cycleBudget > 0) {
                this._cycleBudget -= this.runCycles(this._cycleBudget);
            }
        }
        else {
            do {
                this.runCycles(20000);
            } while (this.now() - now < UNGOVERNED_SLICE_MS);
        }
        this.flushAudio();
    }
    stop() {
        this._running = false;
        if (this._timer !== null) {
            clearInterval(this._timer);
            this._timer = null;
        }
    }
    run() {
        if (this._running)
            return;
        this._running = true;
        this.ready.then(() => {
            if (!this._running || this._timer !== null)
                return;
            this._lastTime = this.now();
            this._cycleBudget = 0;
            this._timer = setInterval(() => this.slice(), TIMER_INTERVAL_MS);
        });
    }
}
//# sourceMappingURL=ExidySorcerer.js.map