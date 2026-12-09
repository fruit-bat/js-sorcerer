import Memory from './ExidyMemory.js';
export default class Ram implements Memory {
    private _memory;
    constructor(memory: Uint8Array);
    readByte(address: number): number;
    writeByte(address: number, data: number): void;
}
