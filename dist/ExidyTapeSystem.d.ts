import Input from './ExidyInput.js';
import Output from './ExidyOutput.js';
import TapeUnit from './ExidyTapeUnit.js';
export default class TapeSystem {
    private _tapeControls;
    private _tapeUnits;
    private _tapeSystemStatus;
    private _tapeSystemControl;
    private _tapeSystemData;
    get status(): Input;
    get dataOutput(): Output;
    get dataInput(): Input;
    get control(): Output;
    get units(): Array<TapeUnit>;
    getUnit(unit: number): TapeUnit;
    reset(): void;
}
