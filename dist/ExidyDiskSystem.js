'use strict';
import ExidyDiskDrive from './ExidyDiskDrive.js';
export const MEM_DISK_REG_START = 0xBE00;
export const MEM_DISK_REG_LEN = 0x10;
const NO_DRIVE = 0x40;
/**
 * The memory mapped Exidy disk controller (registers at 0xBE00 - 0xBE02).
 */
export default class ExidyDiskSystem {
    constructor(memorySystem) {
        this._drives = new Array(4);
        this._activeDrive = null;
        this._activeDriveNumber = NO_DRIVE;
        for (let i = 0; i < this._drives.length; ++i) {
            this._drives[i] = new ExidyDiskDrive(i);
        }
        if (memorySystem) {
            memorySystem.loadDiskSystem(this);
        }
    }
    getDiskDrive(drive) {
        return this._drives[drive];
    }
    insertDisk(disk, drive) {
        this._drives[drive].insert(disk);
    }
    dataReady() {
        return this._activeDrive !== null && this._activeDrive.dataReady();
    }
    home() {
        return this._activeDrive !== null && this._activeDrive.home();
    }
    active() {
        return this._activeDrive !== null;
    }
    activate(drive) {
        this._activeDriveNumber = drive;
        this._activeDrive = this._drives[drive];
        this._activeDrive.activate();
    }
    writeReg0(b) {
        switch (b) {
            case 0xA0: break;
            case 0x20:
                this.activate(0);
                break;
            case 0x21:
                this.activate(1);
                break;
            case 0x22:
                this.activate(2);
                break;
            case 0x23:
                this.activate(3);
                break;
            case 0x60:
                if (this._activeDrive)
                    this._activeDrive.stepBackward();
                break;
            case 0x61:
                if (this._activeDrive)
                    this._activeDrive.stepForward();
                break;
            case 0x80:
                if (this._activeDrive)
                    this._activeDrive.readyWrite();
                break;
        }
    }
    writeReg2(b) {
        if (this._activeDrive !== null) {
            this._activeDrive.writeReg2(b);
        }
    }
    readReg0() {
        return this._activeDrive !== null ? this._activeDrive.readReg0() : 0;
    }
    readReg1() {
        let r = this._activeDriveNumber;
        if (this.active())
            r |= 0x20;
        if (this.home())
            r |= 0x08;
        if (this.dataReady())
            r |= 0x80;
        return r;
    }
    readReg2() {
        return this._activeDrive !== null ? this._activeDrive.readReg2() : 0;
    }
    writeByte(address, b) {
        switch (address - MEM_DISK_REG_START) {
            case 0:
                this.writeReg0(b);
                break;
            case 1:
                this.writeReg0(b);
                break;
            case 2:
                this.writeReg2(b);
                break;
        }
    }
    readByte(address) {
        switch (address - MEM_DISK_REG_START) {
            case 0: return this.readReg0();
            case 1: return this.readReg1();
            case 2: return this.readReg2();
        }
        return 0;
    }
    tick() {
        for (let i = 0; i < this._drives.length; ++i) {
            this._drives[i].tick();
        }
        if (this._activeDrive !== null && !this._activeDrive.active()) {
            this._activeDrive = null;
            this._activeDriveNumber = NO_DRIVE;
        }
    }
    /** The controller and drive state, for snapshots. */
    getState() {
        return {
            activeDrive: this._activeDrive !== null ? this._activeDriveNumber : -1,
            drives: this._drives.map(d => d.getState()),
        };
    }
    setState(state) {
        state.drives.forEach((d, i) => { if (this._drives[i])
            this._drives[i].setState(d); });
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
    reset() {
        for (let i = 0; i < this._drives.length; ++i) {
            this._drives[i].reset();
        }
        this._activeDrive = null;
        this._activeDriveNumber = NO_DRIVE;
    }
}
//# sourceMappingURL=ExidyDiskSystem.js.map