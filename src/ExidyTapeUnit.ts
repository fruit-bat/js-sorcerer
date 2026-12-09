'use strict';

import Tape from './ExidyTape.js';
import TapeUnitMotorControl from './ExidyTapeUnitMotorControl.js';
import Monostable from './ExidyMonostable.js';

export default class TapeUnit {

    private _motorControl: TapeUnitMotorControl;
    private _recordMonostable: Monostable;

    public tape: Tape = null;
    public recordListener: (running: boolean) => void = null;

    public constructor(motorControl: TapeUnitMotorControl) {
        this._motorControl = motorControl;
        this._recordMonostable = new Monostable(
            2000,
            recording => {
                if (this.recordListener) {
                    this.recordListener(recording);
                }
            }
        );
    }

    get readyForRead(): boolean {
        return !!this.tape && this._motorControl.motorOn;
    }

    get readyForWrite(): boolean {
        return !!this.tape && this._motorControl.motorOn;
    }

    get motorOn(): boolean {
        return this._motorControl.motorOn;
    }

    set motorListener(listener: (running: boolean) => void) {
        this._motorControl.listener = listener;
    }

    get motorListener(): (running: boolean) => void {
        return this._motorControl.listener;
    }

    writeByte(data: number): void {
        if (this.readyForWrite) {
            this._recordMonostable.activate();
            this.tape.writeByte(this._motorControl.baud, data);
        }
    }

    readByte(): number {
        return this.readyForRead ? this.tape.readByte(this._motorControl.baud) : 0;
    }

    reset(): void {
        this._motorControl.reset();
        this._recordMonostable.cancel();
    }
}
