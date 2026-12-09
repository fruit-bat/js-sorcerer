import Tape from './ExidyTape.js';
import TapeUnitMotorControl from './ExidyTapeUnitMotorControl.js';
export default class TapeUnit {
    private _motorControl;
    private _recordMonostable;
    tape: Tape;
    recordListener: (running: boolean) => void;
    constructor(motorControl: TapeUnitMotorControl);
    get readyForRead(): boolean;
    get readyForWrite(): boolean;
    get motorOn(): boolean;
    set motorListener(listener: (running: boolean) => void);
    get motorListener(): (running: boolean) => void;
    writeByte(data: number): void;
    readByte(): number;
    reset(): void;
}
