'use strict';

import ExidyDisk from './ExidyDisk.js';
import ExidyDiskDrive, { ExidyDiskDriveState } from './ExidyDiskDrive.js';
import Memory from './ExidyMemory.js';
import MemorySystem from './ExidyMemorySystem.js';

export const MEM_DISK_REG_START = 0xBE00;
export const MEM_DISK_REG_LEN = 0x10;

const NO_DRIVE = 0x40;

export interface ExidyDiskSystemState {
    /** The selected drive (0-3), or -1 for none. */
    activeDrive: number;
    drives: ExidyDiskDriveState[];
}

/**
 * The memory mapped Exidy disk controller (registers at 0xBE00 - 0xBE02).
 */
export default class ExidyDiskSystem implements Memory {

    private _drives = new Array<ExidyDiskDrive>(4);
    private _activeDrive: ExidyDiskDrive = null;
    private _activeDriveNumber: number = NO_DRIVE;

    public constructor(memorySystem?: MemorySystem) {
        for (let i = 0; i < this._drives.length; ++i) {
            this._drives[i] = new ExidyDiskDrive(i);
        }
        if (memorySystem) {
            memorySystem.loadDiskSystem(this);
        }
    }

    public getDiskDrive(drive: number): ExidyDiskDrive {
        return this._drives[drive];
    }

    public insertDisk(disk: ExidyDisk, drive: number): void {
        this._drives[drive].insert(disk);
    }

    private dataReady(): boolean {
        return this._activeDrive !== null && this._activeDrive.dataReady();
    }

    private home(): boolean {
        return this._activeDrive !== null && this._activeDrive.home();
    }

    private active(): boolean {
        return this._activeDrive !== null;
    }

    private activate(drive: number): void {
        this._activeDriveNumber = drive;
        this._activeDrive = this._drives[drive];
        this._activeDrive.activate();
    }

    private writeReg0(b: number): void {
        switch (b) {
            case 0xA0: break;
            case 0x20: this.activate(0); break;
            case 0x21: this.activate(1); break;
            case 0x22: this.activate(2); break;
            case 0x23: this.activate(3); break;
            case 0x60: if (this._activeDrive) this._activeDrive.stepBackward(); break;
            case 0x61: if (this._activeDrive) this._activeDrive.stepForward(); break;
            case 0x80: if (this._activeDrive) this._activeDrive.readyWrite(); break;
        }
    }

    private writeReg2(b: number): void {
        if (this._activeDrive !== null) {
            this._activeDrive.writeReg2(b);
        }
    }

    private readReg0(): number {
        return this._activeDrive !== null ? this._activeDrive.readReg0() : 0;
    }

    private readReg1(): number {
        let r = this._activeDriveNumber;
        if (this.active()) r |= 0x20;
        if (this.home()) r |= 0x08;
        if (this.dataReady()) r |= 0x80;
        return r;
    }

    private readReg2(): number {
        return this._activeDrive !== null ? this._activeDrive.readReg2() : 0;
    }

    public writeByte(address: number, b: number): void {
        switch (address - MEM_DISK_REG_START) {
            case 0: this.writeReg0(b); break;
            case 1: this.writeReg0(b); break;
            case 2: this.writeReg2(b); break;
        }
    }

    public readByte(address: number): number {
        switch (address - MEM_DISK_REG_START) {
            case 0: return this.readReg0();
            case 1: return this.readReg1();
            case 2: return this.readReg2();
        }
        return 0;
    }

    public tick(): void {
        for (let i = 0; i < this._drives.length; ++i) {
            this._drives[i].tick();
        }
        if (this._activeDrive !== null && !this._activeDrive.active()) {
            this._activeDrive = null;
            this._activeDriveNumber = NO_DRIVE;
        }
    }

    /** The controller and drive state, for snapshots. */
    public getState(): ExidyDiskSystemState {
        return {
            activeDrive: this._activeDrive !== null ? this._activeDriveNumber : -1,
            drives: this._drives.map(d => d.getState()),
        };
    }

    public setState(state: ExidyDiskSystemState): void {
        state.drives.forEach((d, i) => { if (this._drives[i]) this._drives[i].setState(d); });
        const drive = state.activeDrive >= 0 ? this._drives[state.activeDrive] : undefined;
        if (drive && drive.active()) {
            this._activeDrive = drive;
            this._activeDriveNumber = state.activeDrive;
        }
        else {
            this._activeDrive = null;
            this._activeDriveNumber = NO_DRIVE;
        }
    }

    public reset(): void {
        for (let i = 0; i < this._drives.length; ++i) {
            this._drives[i].reset();
        }
        this._activeDrive = null;
        this._activeDriveNumber = NO_DRIVE;
    }
}
