'use strict';
export default class TapeUnitMotorControl {
    constructor(motorMask) {
        this._motorOn = false;
        this._baud = 1200;
        this.listener = null;
        this._motorMask = motorMask;
    }
    writeByte(data) {
        const motorOn = (this._motorMask & data) !== 0;
        if (motorOn && !this._motorOn) {
            if (this.listener)
                this.listener(true);
        }
        else if (!motorOn && this._motorOn) {
            if (this.listener)
                this.listener(false);
        }
        this._baud = (data & 0x40) === 0 ? 300 : 1200;
        this._motorOn = motorOn;
    }
    reset() {
        if (this._motorOn && this.listener)
            this.listener(false);
        this._motorOn = false;
        this._baud = 1200;
    }
    get motorOn() {
        return this._motorOn;
    }
    get baud() {
        return this._baud;
    }
}
//# sourceMappingURL=ExidyTapeUnitMotorControl.js.map