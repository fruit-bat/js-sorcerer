import ExidyFile from './ExidyFile.js';
import Keyboard from './ExidyKeyboard.js';
import ExidyDiskSystem from './ExidyDiskSystem.js';
import TapeSystem from './ExidyTapeSystem.js';
import Centronics from './ExidyCentronics.js';
import MemoryRegion from './ExidyMemoryRegion.js';
import ExidyAudioOutput from './ExidyAudioOutput.js';
export declare const CPU_CYCLES_PER_SECOND = 4000000;
export default class ExidySorcerer {
    private cpu;
    private memorySystem;
    private io;
    private ready;
    private filesystem;
    private diskSystem;
    private diskCycles;
    private tapeSystem;
    private centronicsSystem;
    private parallelPort;
    private _keyboard;
    private _govern;
    private _speed;
    private _running;
    private _timer;
    private _lastTime;
    private _cycleBudget;
    private _audio;
    private _audioBuffer;
    private _audioIndex;
    private _audioPhase;
    private readRom;
    private readMonitorRom;
    constructor(filesystem: ExidyFile);
    /**
     * Whether data is a .snp snapshot: the header and 64K of memory, followed by
     * nothing or by the disk state that saveSnpToArray adds.
     */
    static isSnapshot(data: Uint8Array): boolean;
    /** Resolves once the ROMs have loaded and the machine has been reset. */
    whenReady(): Promise<void>;
    get keyboard(): Keyboard;
    get screenCanvas(): HTMLCanvasElement;
    ejectRom(): void;
    loadRomFromArray(data: Uint8Array): void;
    /**
     * Load a snapshot: the CPU, all 64K of memory and, if the snapshot has it,
     * the disk controller state (see saveSnpToArray).
     */
    loadSnpFromArray(data: Uint8Array): void;
    /**
     * Snapshot the CPU and all 64K of memory in .snp format, followed by the disk
     * controller state. A snapshot taken in the middle of a disk transfer needs that:
     * the CPU may be waiting for the drive to reach a sector, and would wait forever if
     * the drive were not running. Programs that read .snp files only read the first
     * 28 + 65536 bytes, so they ignore the extra state.
     */
    saveSnpToArray(): Uint8Array;
    obtainDiskSystem(): Promise<ExidyDiskSystem>;
    load(snap: string): void;
    loadRomPack(rom: string): void;
    loadDisk(unit: number, file: string): void;
    obtainTapeSystem(): Promise<TapeSystem>;
    loadTape(unit: number, file: string): void;
    set centronics(device: Centronics);
    /** When true (the default) the CPU runs at the speed of a real Sorcerer. */
    set govern(govern: boolean);
    get govern(): boolean;
    /** Speed multiplier used when governed (1 = 4MHz, 2 = 8MHz, ...). */
    set speed(speed: number);
    get speed(): number;
    /** Where to send sound (generated from the parallel port); null for silence. */
    set audioOutput(audio: ExidyAudioOutput);
    get audioOutput(): ExidyAudioOutput;
    get running(): boolean;
    getMem(start: number, length: number): Uint8Array;
    getMemRegions(): Array<MemoryRegion>;
    /** Equivalent to pressing the reset keys: resets the CPU and peripherals but keeps RAM. */
    reset(): void;
    /**
     * Run the CPU for (at least) the given number of cycles.
     * Returns the number of cycles actually run.
     */
    runCycles(cycles: number): number;
    private sampleAudio;
    private flushAudio;
    private now;
    private slice;
    stop(): void;
    run(): void;
}
