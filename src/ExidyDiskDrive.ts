'use strict';

import ExidyDisk from './ExidyDisk.js';
import { SECTORS_PER_TRACK, NUMBER_OF_TRACKS, BYTES_PER_SECTOR, ACTIVE_FOR_TICKS } from './ExidyDiskConsts.js';
import Monostable from './ExidyMonostable.js';

export interface ExidyDiskDriveState {
    activeCount: number;
    sectorNumber: number;
    trackNumber: number;
    newSector: boolean;
    sectorIndex: number;
    dataReady: boolean;
    seekTrack: number;
    seekSector: number;
}

/**
 * One Micropolis-style hard-sectored drive of the Exidy disk system.
 *
 * Behaviour follows the pico-sorcerer-2 implementation: the sector under the
 * head advances on every tick; when a new sector arrives, the drive latches
 * the position to read from/write to and raises "data ready".
 */
export default class ExidyDiskDrive {

    private _activeCount = 0;
    private _sectorNumber = 0;
    private _trackNumber = 0;
    private _newSector = false;
    private _sectorIndex = 0;
    private _dataReady = false;
    private _seekTrack = 0;
    private _seekSector = 0;
    private _disk: ExidyDisk = null;
    private _unitNumber: number;
    private _writeMonostable: Monostable;
    // What motorListener was last told, so every change is reported exactly once
    private _motorOn = false;

    /** Number of bytes read from the disk so far; watch it to show read activity. */
    public readCount = 0;

    public motorListener: (running: boolean) => void = null;
    public writeListener: (running: boolean) => void = null;

    public constructor(unitNumber: number) {
        this._unitNumber = unitNumber;
        this._writeMonostable = new Monostable(
            2000,
            writing => {
                if (this.writeListener) {
                    this.writeListener(writing);
                }
            }
        );
    }

    public getUnitLetter(): string {
        return 'ABCD'.charAt(this._unitNumber);
    }

    public set disk(disk: ExidyDisk) {
        this.insert(disk);
    }

    public get disk(): ExidyDisk {
        return this._disk;
    }

    public insert(disk: ExidyDisk): ExidyDisk {
        const previous = this._disk;
        if (disk === null) {
            this.deactivate();
        }
        this._disk = disk;
        this._dataReady = false;
        return previous;
    }

    public eject(): ExidyDisk {
        return this.insert(null);
    }

    public diskIn(): boolean {
        return this._disk !== null;
    }

    public get trackNumber(): number {
        return this._trackNumber;
    }

    public dataReady(): boolean {
        return this._dataReady;
    }

    public home(): boolean {
        return this._trackNumber === 0;
    }

    private keepActive(): void {
        if (this.active()) {
            this._activeCount = ACTIVE_FOR_TICKS;
        }
    }

    public stepForward(): void {
        this._dataReady = false;
        this._sectorIndex = 0;
        this.keepActive();
        if (this._trackNumber < NUMBER_OF_TRACKS - 1) {
            ++this._trackNumber;
        }
    }

    public stepBackward(): void {
        this._dataReady = false;
        this._sectorIndex = 0;
        this.keepActive();
        if (this._trackNumber > 0) {
            --this._trackNumber;
        }
    }

    public active(): boolean {
        return this._activeCount > 0;
    }

    /** True while the drive motor runs (and its activity light is on). */
    public get motorOn(): boolean {
        return this._motorOn;
    }

    private setMotor(on: boolean): void {
        if (on === this._motorOn) return;
        this._motorOn = on;
        if (this.motorListener) this.motorListener(on);
    }

    public activate(): void {
        this._dataReady = false;
        this._sectorIndex = 0;
        this._sectorNumber = 0;
        if (this._disk !== null && this._activeCount === 0) {
            this._activeCount = ACTIVE_FOR_TICKS;
            this.seekDisk();
            this.setMotor(true);
        }
    }

    private deactivate(): void {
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
    public getState(): ExidyDiskDriveState {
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

    public setState(state: ExidyDiskDriveState): void {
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

    public reset(): void {
        this.deactivate();
        this._writeMonostable.cancel();
    }

    public readyWrite(): void {
        this.keepActive();
    }

    private seekDisk(): void {
        this._seekTrack = this._trackNumber;
        this._seekSector = this._sectorNumber;
    }

    public writeReg2(b: number): void {
        this.keepActive();
        if (this._disk !== null && this.active() && this._sectorIndex < BYTES_PER_SECTOR) {
            this._writeMonostable.activate();
            this._disk.write(this._seekTrack, this._seekSector, this._sectorIndex++, b);
        }
    }

    public readReg0(): number {
        this.keepActive();
        let r = this._sectorNumber;
        if (this._newSector) {
            r |= 0x80;
            this._newSector = false;
        }
        return r;
    }

    public readReg2(): number {
        this.keepActive();
        if (this._disk !== null && this.active() && this._sectorIndex < BYTES_PER_SECTOR) {
            this.readCount++;
            return this._disk.read(this._seekTrack, this._seekSector, this._sectorIndex++) & 0xff;
        }
        return 0;
    }

    public tick(): void {
        if (!this.active()) return;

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
