export default class TapeUnitMotorControl {
    private _motorOn;
    private _baud;
    private _motorMask;
    listener: (running: boolean) => void;
    constructor(motorMask: number);
    writeByte(data: number): void;
    reset(): void;
    get motorOn(): boolean;
    get baud(): number;
}
