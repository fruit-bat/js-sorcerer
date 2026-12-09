import ExidyMemoryType from './ExidyMemoryType.js';
export default class ExidyMemoryRegion {
    private _memoryType;
    private _start;
    private _length;
    constructor(memoryType: ExidyMemoryType, start: number, length: number);
    get start(): number;
    get length(): number;
    get memoryType(): ExidyMemoryType;
    private hex;
    get text(): string;
    static getSnp2Size(): number;
    saveSnp2(data: Uint8Array, address: number): number;
    static loadSnp2(data: Uint8Array, address: number): ExidyMemoryRegion;
}
