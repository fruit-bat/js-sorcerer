'use strict';

export default class TapeUnitMotorControl {

    private _motorOn = false;
    private _baud = 1200;
    private _motorMask: number;

    public listener: (running: boolean) => void = null;

    constructor(motorMask: number) {
        this._motorMask = motorMask;
    }

    writeByte(data: number): void {
        const motorOn = (this._motorMask & data) !== 0;

        if (motorOn && !this._motorOn) {
            if (this.listener) this.listener(true);
        }
        else if (!motorOn && this._motorOn) {
            if (this.listener) this.listener(false);
        }
        this._baud = (data & 0x40) === 0 ? 300 : 1200;
        this._motorOn = motorOn;
    }

    reset(): void {
        if (this._motorOn && this.listener) this.listener(false);
        this._motorOn = false;
        this._baud = 1200;
    }

    get motorOn(): boolean {
        return this._motorOn;
    }

    get baud(): number {
        return this._baud;
    }
}
