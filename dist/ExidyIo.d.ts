import Input from './ExidyInput.js';
import Output from './ExidyOutput.js';
declare class InputMultiplexor implements Input {
    private handlers;
    constructor();
    readByte(address: number): number;
    setHandler(address: number, handler: Input): void;
}
declare class OutputMultiplexor implements Output {
    private handlers;
    constructor();
    writeByte(address: number, data: number): void;
    addHandler(address: number, handler: Output): void;
}
export declare class IoSystem {
    private _input;
    private _output;
    get output(): OutputMultiplexor;
    get input(): InputMultiplexor;
}
export {};
