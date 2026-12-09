import Memory from './ExidyMemory.js';
import MemoryType from './ExidyMemoryType.js';
export default class MemoryTyped {
    private _memoryType;
    private _memory;
    constructor(memory: Memory, memoryType: MemoryType);
    memoryType(): MemoryType;
    memory(): Memory;
}
