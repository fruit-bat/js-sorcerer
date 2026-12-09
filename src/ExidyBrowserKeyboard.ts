'use strict';

import Keyboard from './ExidyKeyboard.js';

/**
 * Maps physical PC keys (KeyboardEvent.code, which is independent of the
 * keyboard layout) onto the Sorcerer keyboard. Follows the USB HID mapping
 * used by pico-sorcerer-2.
 */
const CODE_TO_KEYID: { [code: string]: string } = {
    Backspace: 'BACK SPACE',
    Tab: 'Tab',
    Enter: 'ENTER',
    ShiftLeft: 'SHIFT',
    ShiftRight: 'SHIFT',
    ControlLeft: 'CTRL',
    ControlRight: 'CTRL',
    Escape: 'ESC',
    Space: 'SPACE',
    F9: 'RUN STOP',
    Pause: 'RUN STOP',
    Delete: 'Delete',
    Digit0: '0',
    Digit1: '1',
    Digit2: '2',
    Digit3: '3',
    Digit4: '4',
    Digit5: '5',
    Digit6: '6',
    Digit7: '7',
    Digit8: '8',
    Digit9: '9',
    Semicolon: ';',
    KeyA: 'A',
    KeyB: 'B',
    KeyC: 'C',
    KeyD: 'D',
    KeyE: 'E',
    KeyF: 'F',
    KeyG: 'G',
    KeyH: 'H',
    KeyI: 'I',
    KeyJ: 'J',
    KeyK: 'K',
    KeyL: 'L',
    KeyM: 'M',
    KeyN: 'N',
    KeyO: 'O',
    KeyP: 'P',
    KeyQ: 'Q',
    KeyR: 'R',
    KeyS: 'S',
    KeyT: 'T',
    KeyU: 'U',
    KeyV: 'V',
    KeyW: 'W',
    KeyX: 'X',
    KeyY: 'Y',
    KeyZ: 'Z',
    AltRight: 'GRAPHIC',
    F1: 'GRAPHIC',
    F8: 'Clear',
    F5: 'Repeat',
    Backquote: '^',
    Equal: '^',
    Minus: '-',
    Comma: ',',
    Period: '.',
    Slash: '/',
    BracketLeft: '[',
    BracketRight: ']',
    IntlBackslash: 'Backslash',
    Quote: '@',
    // On ISO (e.g. UK) keyboards this is the '#' key next to Enter
    Backslash: ':',
    Numpad0: 'NUM_0',
    Numpad1: 'NUM_1',
    Numpad2: 'NUM_2',
    Numpad3: 'NUM_3',
    Numpad4: 'NUM_4',
    Numpad5: 'NUM_5',
    Numpad6: 'NUM_6',
    Numpad7: 'NUM_7',
    Numpad8: 'NUM_8',
    Numpad9: 'NUM_9',
    NumpadMultiply: 'NUM_*',
    NumpadAdd: 'NUM_+',
    NumpadSubtract: 'NUM_-',
    NumpadDivide: 'NUM_/',
    NumpadDecimal: 'NUM_.',
    NumpadEnter: 'LINE FEED',
    NumLock: 'NUM_=',
    NumpadEqual: 'NUM_=',
    F6: 'Unknown1',
    F7: 'Unknown2',
    ArrowLeft: 'NUM_4',
    ArrowUp: 'NUM_8',
    ArrowRight: 'NUM_6',
    ArrowDown: 'NUM_2',
};

/**
 * Legacy KeyboardEvent.keyCode mapping, kept for callers of
 * browserKeyDown / browserKeyUp.
 */
const KEYCODE_TO_KEYID: { [keyCode: number]: string } = {
    8: 'BACK SPACE', 9: 'Tab', 13: 'ENTER', 16: 'SHIFT', 17: 'CTRL', 27: 'ESC',
    32: 'SPACE', 37: 'NUM_4', 38: 'NUM_8', 39: 'NUM_6', 40: 'NUM_2', 46: 'Delete',
    48: '0', 49: '1', 50: '2', 51: '3', 52: '4', 53: '5', 54: '6', 55: '7', 56: '8', 57: '9',
    59: ';',
    65: 'A', 66: 'B', 67: 'C', 68: 'D', 69: 'E', 70: 'F', 71: 'G', 72: 'H', 73: 'I',
    74: 'J', 75: 'K', 76: 'L', 77: 'M', 78: 'N', 79: 'O', 80: 'P', 81: 'Q', 82: 'R',
    83: 'S', 84: 'T', 85: 'U', 86: 'V', 87: 'W', 88: 'X', 89: 'Y', 90: 'Z',
    96: 'NUM_0', 97: 'NUM_1', 98: 'NUM_2', 99: 'NUM_3', 100: 'NUM_4', 101: 'NUM_5',
    102: 'NUM_6', 103: 'NUM_7', 104: 'NUM_8', 105: 'NUM_9', 106: 'NUM_*', 107: 'NUM_+',
    109: 'NUM_-', 110: 'NUM_.', 111: 'NUM_/',
    112: 'GRAPHIC', 116: 'Repeat', 117: 'Unknown1', 118: 'Unknown2', 119: 'Clear', 120: 'RUN STOP',
    163: '^', 173: '-', 186: ';', 187: '^', 188: ',', 189: '-', 190: '.', 191: '/',
    192: '@', 219: '[', 220: 'Backslash', 221: ']', 222: ':'
};

export default class BrowserKeyboard {

    private _keyboard: Keyboard;
    private _shiftLock = false;

    public constructor(keyboard: Keyboard) {
        this._keyboard = keyboard;
    }

    /** Returns the Sorcerer key id for a KeyboardEvent.code, if mapped. */
    public static keyIdForCode(code: string): string | undefined {
        return Object.prototype.hasOwnProperty.call(CODE_TO_KEYID, code) ? CODE_TO_KEYID[code] : undefined;
    }

    /**
     * Handle a keydown event. Returns true if the key was used by the emulator
     * (the caller should then call preventDefault()).
     */
    public keyDown(event: KeyboardEvent): boolean {
        if (event.code === 'CapsLock') {
            if (!event.repeat) {
                this._shiftLock = !this._shiftLock;
                if (this._shiftLock) this._keyboard.pressKey('SHIFT LOCK');
                else this._keyboard.releaseKey('SHIFT LOCK');
            }
            return true;
        }
        const keyId = BrowserKeyboard.keyIdForCode(event.code);
        if (keyId) {
            this._keyboard.pressKey(keyId);
            return true;
        }
        return false;
    }

    /** Handle a keyup event. Returns true if the key was used by the emulator. */
    public keyUp(event: KeyboardEvent): boolean {
        if (event.code === 'CapsLock') return true;
        const keyId = BrowserKeyboard.keyIdForCode(event.code);
        if (keyId) {
            this._keyboard.releaseKey(keyId);
            return true;
        }
        return false;
    }

    /** Release all held keys (call when focus is lost, to avoid stuck keys). */
    public releaseAll(): void {
        this._keyboard.releaseAll();
        this._shiftLock = false;
    }

    /** @deprecated use keyDown(event) */
    public browserKeyUp(key: number): void {
        const keyId = KEYCODE_TO_KEYID[key];
        if (keyId) {
            this._keyboard.releaseKey(keyId);
        }
    }

    /** @deprecated use keyUp(event) */
    public browserKeyDown(key: number): void {
        const keyId = KEYCODE_TO_KEYID[key];
        if (keyId) {
            this._keyboard.pressKey(keyId);
        }
    }
}
