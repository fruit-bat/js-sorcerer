import Ram from './ExidyMemoryRam.js';
export default class ExidyScreen extends Ram {
    private charsCanvas;
    private screenCanvas;
    private screenCtx;
    constructor(memory: Uint8Array, charsCanvas: HTMLCanvasElement);
    get canvas(): HTMLCanvasElement;
    writeByte(address: number, data: number): void;
    private updateByte;
    charUpdated(updatedChar: number, updatedRow: number): void;
    updateAll(): void;
}
