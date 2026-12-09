'use strict';

import Tape from './ExidyTape.js';

/**
 * A tape held in memory. Reading past the end rewinds the tape; writing past
 * the end extends it.
 */
export default class ArrayTape implements Tape {

    private _index = 0;
    private _length: number;
    private _data: Uint8Array;

    constructor(data: Uint8Array = new Uint8Array(0)) {
        this._data = data;
        this._length = data.length;
    }

    /** The recorded contents of the tape. */
    get data(): Uint8Array {
        return this._data.subarray(0, this._length);
    }

    get length(): number {
        return this._length;
    }

    get position(): number {
        return this._index;
    }

    rewind(): void {
        this._index = 0;
    }

    readByte(baud: number): number {
        if (this._index >= this._length) {
            this._index = 0;
            if (this._length === 0) return 0;
        }
        return this._data[this._index++];
    }

    writeByte(baud: number, data: number): void {
        if (this._index >= this._data.length) {
            const grown = new Uint8Array(Math.max(4096, this._data.length * 2));
            grown.set(this._data);
            this._data = grown;
        }
        this._data[this._index++] = data;
        if (this._index > this._length) this._length = this._index;
    }
}
