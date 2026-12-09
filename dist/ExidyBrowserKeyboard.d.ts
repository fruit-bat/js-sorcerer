import Keyboard from './ExidyKeyboard.js';
export default class BrowserKeyboard {
    private _keyboard;
    private _shiftLock;
    constructor(keyboard: Keyboard);
    /** Returns the Sorcerer key id for a KeyboardEvent.code, if mapped. */
    static keyIdForCode(code: string): string | undefined;
    /**
     * Handle a keydown event. Returns true if the key was used by the emulator
     * (the caller should then call preventDefault()).
     */
    keyDown(event: KeyboardEvent): boolean;
    /** Handle a keyup event. Returns true if the key was used by the emulator. */
    keyUp(event: KeyboardEvent): boolean;
    /** Release all held keys (call when focus is lost, to avoid stuck keys). */
    releaseAll(): void;
    /** @deprecated use keyDown(event) */
    browserKeyUp(key: number): void;
    /** @deprecated use keyUp(event) */
    browserKeyDown(key: number): void;
}
