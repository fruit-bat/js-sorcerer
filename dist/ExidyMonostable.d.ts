/**
 * Re-triggerable monostable: calls the listener with true when first
 * activated and with false once it has not been activated for a period.
 */
export default class ExidyMonostable {
    private _periodMillis;
    private _activate;
    private _listener;
    private _interval;
    constructor(periodMillis: number, listener: (running: boolean) => void);
    activate(): void;
    cancel(): void;
}
