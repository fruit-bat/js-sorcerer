import Ram from './ExidyMemoryRam.js';
export default class ExidyCharacters extends Ram {
    private charsCanvas;
    private charsCtx;
    private byteCanvas;
    private byteCtx;
    private charUpdated;
    constructor(memory: Uint8Array, charsCanvas: HTMLCanvasElement, charUpdated: (char: number, row: number) => void);
    writeByte(address: number, data: number): void;
    updateAll(): void;
}
