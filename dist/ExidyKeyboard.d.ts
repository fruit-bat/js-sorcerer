import Input from './ExidyInput.js';
import Output from './ExidyOutput.js';
export default class Keyboard implements Input, Output {
    private activeScanLine;
    private line;
    private _keymap;
    listener: (keyId: string, pressed: boolean) => void;
    constructor();
    /** The ids of all keys on the keyboard. */
    get keyIds(): string[];
    hasKey(keyId: string): boolean;
    readByte(address: number): number;
    writeByte(address: number, data: number): void;
    private release;
    private press;
    private isPressed;
    pressKey(keyId: string): void;
    releaseKey(keyId: string): void;
    isKeyPressed(keyId: string): boolean;
    /** Release every key, e.g. when the emulator loses keyboard focus. */
    releaseAll(): void;
}
