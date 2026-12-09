export default class ExidyMemoryRegionType {
    private _code;
    private _description;
    private _start;
    private _length;
    constructor(code: number, description: string, start: number, end: number);
    get code(): number;
    get description(): string;
    get start(): number;
    get length(): number;
}
