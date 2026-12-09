'use strict';
import Monostable from './ExidyMonostable.js';
export default class TapeUnit {
    constructor(motorControl) {
        this.tape = null;
        this.recordListener = null;
        this._motorControl = motorControl;
        this._recordMonostable = new Monostable(2000, recording => {
            if (this.recordListener) {
                this.recordListener(recording);
            }
        });
    }
    get readyForRead() {
        return !!this.tape && this._motorControl.motorOn;
    }
    get readyForWrite() {
        return !!this.tape && this._motorControl.motorOn;
    }
    get motorOn() {
        return this._motorControl.motorOn;
    }
    set motorListener(listener) {
        this._motorControl.listener = listener;
    }
    get motorListener() {
        return this._motorControl.listener;
    }
    writeByte(data) {
        if (this.readyForWrite) {
            this._recordMonostable.activate();
            this.tape.writeByte(this._motorControl.baud, data);
        }
    }
    readByte() {
        return this.readyForRead ? this.tape.readByte(this._motorControl.baud) : 0;
    }
    reset() {
        this._motorControl.reset();
        this._recordMonostable.cancel();
    }
}
//# sourceMappingURL=ExidyTapeUnit.js.map