'use strict';

/**
 * Re-triggerable monostable: calls the listener with true when first
 * activated and with false once it has not been activated for a period.
 */
export default class ExidyMonostable {

    private _periodMillis: number;
    private _activate = false;
    private _listener: (running: boolean) => void;
    private _interval: ReturnType<typeof setInterval> = null;

    public constructor(periodMillis: number, listener: (running: boolean) => void) {
        this._periodMillis = periodMillis;
        this._listener = listener;
    }

    public activate(): void {
        if (this._interval) {
            this._activate = true;
        }
        else {
            this._activate = false;
            this._listener(true);
            this._interval = setInterval(() => {
                if (this._activate) {
                    this._activate = false;
                }
                else {
                    this.cancel();
                }
            }, this._periodMillis);
        }
    }

    public cancel(): void {
        if (this._interval) {
            clearInterval(this._interval);
            this._interval = null;
            this._activate = false;
            this._listener(false);
        }
    }
}
