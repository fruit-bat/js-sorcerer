import ExidyDisk from './ExidyDisk.js';
import ExidyDiskDrive, { ExidyDiskDriveState } from './ExidyDiskDrive.js';
import Memory from './ExidyMemory.js';
import MemorySystem from './ExidyMemorySystem.js';
export declare const MEM_DISK_REG_START = 48640;
export declare const MEM_DISK_REG_LEN = 16;
export interface ExidyDiskSystemState {
    /** The selected drive (0-3), or -1 for none. */
    activeDrive: number;
    drives: ExidyDiskDriveState[];
}
/**
 * The memory mapped Exidy disk controller (registers at 0xBE00 - 0xBE02).
 */
export default class ExidyDiskSystem implements Memory {
    private _drives;
    private _activeDrive;
    private _activeDriveNumber;
    constructor(memorySystem?: MemorySystem);
    getDiskDrive(drive: number): ExidyDiskDrive;
    insertDisk(disk: ExidyDisk, drive: number): void;
    private dataReady;
    private home;
    private active;
    private activate;
    private writeReg0;
    private writeReg2;
    private readReg0;
    private readReg1;
    private readReg2;
    writeByte(address: number, b: number): void;
    readByte(address: number): number;
    tick(): void;
    /** The controller and drive state, for snapshots. */
    getState(): ExidyDiskSystemState;
    setState(state: ExidyDiskSystemState): void;
    reset(): void;
}
