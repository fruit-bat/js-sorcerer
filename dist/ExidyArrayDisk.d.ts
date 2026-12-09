import ExidyDisk from './ExidyDisk.js';
export default class ExidyArrayDisk implements ExidyDisk {
    private _data;
    constructor(data: Uint8Array);
    private toIndex;
    read(track: number, sector: number, offset: number): number;
    write(track: number, sector: number, offset: number, data: number): void;
}
