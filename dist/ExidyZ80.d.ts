import Memory from './ExidyMemory.js';
import Input from './ExidyInput.js';
import Output from './ExidyOutput.js';
export declare class ExidyZ80 {
    private cpu;
    constructor(memory: Memory, input: Input, output: Output);
    reset(address?: number): void;
    executeInstruction(): number;
    interrupt(non_maskable: boolean, value: number): void;
    getState(): any;
    setState(state: any): void;
    decodeFlags(flags: number): any;
    encodeFlags(flags: any): number;
    /** Save the CPU registers as the 28 byte header of a .snp snapshot (see load). */
    save(): Uint8Array;
    /**
     * Load the CPU registers from the 28 byte header of a .snp snapshot.
     *
     *  0 I, 1-2 HL', 3-4 DE', 5-6 BC', 7 F', 8 A', 9-10 HL, 11-12 DE,
     *  13-14 BC, 15-16 IY, 17-18 IX, 19 IFF, 20 R, 21 F, 22 A, 23-24 SP,
     *  25 IM, 26-27 PC
     */
    load(data: Uint8Array): void;
}
