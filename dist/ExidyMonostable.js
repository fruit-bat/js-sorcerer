'use strict';
/**
 * Re-triggerable monostable: calls the listener with true when first
 * activated and with false once it has not been activated for a period.
 */
export default class ExidyMonostable {
    constructor(periodMillis, listener) {
        this._activate = false;
        this._interval = null;
        this._periodMillis = periodMillis;
        this._listener = listener;
    }
    activate() {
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
    cancel() {
        if (this._interval) {
            clearInterval(this._interval);
            this._interval = null;
            this._activate = false;
            this._listener(false);
        }
    }
}
//# sourceMappingURL=ExidyMonostable.js.map