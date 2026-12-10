'use strict';
import { SECTORS_PER_TRACK, NUMBER_OF_TRACKS, BYTES_PER_SECTOR, ACTIVE_FOR_TICKS } from './ExidyDiskConsts.js';
import Monostable from './ExidyMonostable.js';
/**
 * One Micropolis-style hard-sectored drive of the Exidy disk system.
 *
 * Behaviour follows the pico-sorcerer-2 implementation: the sector under the
 * head advances on every tick; when a new sector arrives, the drive latches
 * the position to read from/write to and raises "data ready".
 */
export default class ExidyDiskDrive {
    constructor(unitNumber) {
        this._activeCount = 0;
        this._sectorNumber = 0;
        this._trackNumber = 0;
        this._newSector = false;
        this._sectorIndex = 0;
        this._dataReady = false;
        this._seekTrack = 0;
        this._seekSector = 0;
        this._disk = null;
        // What motorListener was last told, so every change is reported exactly once
        this._motorOn = false;
        /** Number of bytes read from the disk so far; watch it to show read activity. */
        this.readCount = 0;
        this.motorListener = null;
        this.writeListener = null;
        this._unitNumber = unitNumber;
        this._writeMonostable = new Monostable(2000, writing => {
            if (this.writeListener) {
                this.writeListener(writing);
            }
        });
    }
    getUnitLetter() {
        return 'ABCD'.charAt(this._unitNumber);
    }
    set disk(disk) {
        this.insert(disk);
    }
    get disk() {
        return this._disk;
    }
    insert(disk) {
        const previous = this._disk;
        if (disk === null) {
            this.deactivate();
        }
        this._disk = disk;
        this._dataReady = false;
        return previous;
    }
    eject() {
        return this.insert(null);
    }
    diskIn() {
        return this._disk !== null;
    }
    get trackNumber() {
        return this._trackNumber;
    }
    dataReady() {
        return this._dataReady;
    }
    home() {
        return this._trackNumber === 0;
    }
    keepActive() {
        if (this.active()) {
            this._activeCount = ACTIVE_FOR_TICKS;
        }
    }
    stepForward() {
        this._dataReady = false;
        this._sectorIndex = 0;
        this.keepActive();
        if (this._trackNumber < NUMBER_OF_TRACKS - 1) {
            ++this._trackNumber;
        }
    }
    stepBackward() {
        this._dataReady = false;
        this._sectorIndex = 0;
        this.keepActive();
        if (this._trackNumber > 0) {
            --this._trackNumber;
        }
    }
    active() {
        return this._activeCount > 0;
    }
    /** True while the drive motor runs (and its activity light is on). */
    get motorOn() {
        return this._motorOn;
    }
    setMotor(on) {
        if (on === this._motorOn)
            return;
        this._motorOn = on;
        if (this.motorListener)
            this.motorListener(on);
    }
    activate() {
        this._dataReady = false;
        this._sectorIndex = 0;
        this._sectorNumber = 0;
        if (this._disk !== null && this._activeCount === 0) {
            this._activeCount = ACTIVE_FOR_TICKS;
            this.seekDisk();
            this.setMotor(true);
        }
    }
    deactivate() {
        this._activeCount = 0;
        this._sectorNumber = 0;
        this._trackNumber = 0;
        this._newSector = false;
        this._dataReady = false;
        this._sectorIndex = 0;
        // Also reached when the activity count has just run out in tick()
        this.setMotor(false);
    }
    /** The drive's moving parts, for snapshots. The disk itself is not included. */
    getState() {
        return {
            activeCount: this._activeCount,
            sectorNumber: this._sectorNumber,
            trackNumber: this._trackNumber,
            newSector: this._newSector,
            sectorIndex: this._sectorIndex,
            dataReady: this._dataReady,
            seekTrack: this._seekTrack,
            seekSector: this._seekSector,
        };
    }
    setState(state) {
        // A drive with no disk in it cannot be running
        this._activeCount = this._disk !== null ? state.activeCount : 0;
        this._sectorNumber = state.sectorNumber;
        this._trackNumber = state.trackNumber;
        this._newSector = state.newSector;
        this._sectorIndex = state.sectorIndex;
        this._dataReady = state.dataReady;
        this._seekTrack = state.seekTrack;
        this._seekSector = state.seekSector;
        this.setMotor(this.active());
    }
    reset() {
        this.deactivate();
        this._writeMonostable.cancel();
    }
    readyWrite() {
        this.keepActive();
    }
    seekDisk() {
        this._seekTrack = this._trackNumber;
        this._seekSector = this._sectorNumber;
    }
    writeReg2(b) {
        this.keepActive();
        if (this._disk !== null && this.active() && this._sectorIndex < BYTES_PER_SECTOR) {
            this._writeMonostable.activate();
            this._disk.write(this._seekTrack, this._seekSector, this._sectorIndex++, b);
        }
    }
    readReg0() {
        this.keepActive();
        let r = this._sectorNumber;
        if (this._newSector) {
            r |= 0x80;
            this._newSector = false;
        }
        return r;
    }
    readReg2() {
        this.keepActive();
        if (this._disk !== null && this.active() && this._sectorIndex < BYTES_PER_SECTOR) {
            this.readCount++;
            return this._disk.read(this._seekTrack, this._seekSector, this._sectorIndex++) & 0xff;
        }
        return 0;
    }
    tick() {
        if (!this.active())
            return;
        this._sectorNumber++;
        // A transfer is in progress: hold off the next sector once
        if (this._sectorIndex > 0 && this._sectorIndex < BYTES_PER_SECTOR && this._dataReady) {
            this._dataReady = false;
            return;
        }
        this._dataReady = true;
        this._sectorIndex = 0;
        if (this._sectorNumber >= SECTORS_PER_TRACK) {
            this._sectorNumber = 0;
        }
        this._newSector = true;
        this._activeCount--;
        if (!this.active()) {
            this.deactivate();
        }
        else {
            this.seekDisk();
        }
    }
}
//# sourceMappingURL=ExidyDiskDrive.js.map