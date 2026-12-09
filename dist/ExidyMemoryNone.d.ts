import Memory from './ExidyMemory.js';
export default class NoMemory implements Memory {
    constructor();
    readByte(address: number): number;
    writeByte(address: number, data: number): void;
}
