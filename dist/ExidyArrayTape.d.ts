import Tape from './ExidyTape.js';
/**
 * A tape held in memory. Reading past the end rewinds the tape; writing past
 * the end extends it.
 */
export default class ArrayTape implements Tape {
    private _index;
    private _length;
    private _data;
    constructor(data?: Uint8Array);
    /** The recorded contents of the tape. */
    get data(): Uint8Array;
    get length(): number;
    get position(): number;
    rewind(): void;
    readByte(baud: number): number;
    writeByte(baud: number, data: number): void;
}
