import ExidyDisk from './ExidyDisk.js';
/**
 * One Micropolis-style hard-sectored drive of the Exidy disk system.
 *
 * Behaviour follows the pico-sorcerer-2 implementation: the sector under the
 * head advances on every tick; when a new sector arrives, the drive latches
 * the position to read from/write to and raises "data ready".
 */
export default class ExidyDiskDrive {
    private _activeCount;
    private _sectorNumber;
    private _trackNumber;
    private _newSector;
    private _sectorIndex;
    private _dataReady;
    private _seekTrack;
    private _seekSector;
    private _disk;
    private _unitNumber;
    private _writeMonostable;
    /** Number of bytes read from the disk so far; watch it to show read activity. */
    readCount: number;
    motorListener: (running: boolean) => void;
    writeListener: (running: boolean) => void;
    constructor(unitNumber: number);
    getUnitLetter(): string;
    set disk(disk: ExidyDisk);
    get disk(): ExidyDisk;
    insert(disk: ExidyDisk): ExidyDisk;
    eject(): ExidyDisk;
    diskIn(): boolean;
    get trackNumber(): number;
    dataReady(): boolean;
    home(): boolean;
    private keepActive;
    stepForward(): void;
    stepBackward(): void;
    active(): boolean;
    activate(): void;
    private deactivate;
    reset(): void;
    readyWrite(): void;
    private seekDisk;
    writeReg2(b: number): void;
    readReg0(): number;
    readReg2(): number;
    tick(): void;
}
