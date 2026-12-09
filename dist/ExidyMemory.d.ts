export declare const MEMORY_SIZE_IN_BYTES = 65536;
export declare const CHARS_START = 63488;
export declare const SCREEN_START = 61568;
export declare const SCREEN_WIDTH = 64;
export declare const SCREEN_HEIGHT = 30;
export declare const SCREEN_SIZE_BYTES: number;
export declare const CHARS_SIZE_BYTES: number;
/**
 * Interface to describe the memory processor bus
 */
export default interface Memory {
    /**
     * Read a byte from memory
     *
     * @param {number} address The address to read from
     * @return The byte read
     */
    readByte(address: number): number;
    /**
     * Write a byte into memory
     *
     * @param {number} address The address to be written to
     * @param {number} data The byte to be written
     */
    writeByte(address: number, data: number): any;
}
