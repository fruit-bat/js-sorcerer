import ExidyAudioOutput from './ExidyAudioOutput.js';
/**
 * Plays emulator sound through the Web Audio API.
 *
 * Browsers only allow audio to start after a user gesture, so create (or
 * resume()) this from a click or key handler.
 */
export default class ExidyWebAudio implements ExidyAudioOutput {
    private _context;
    private _gain;
    private _nextTime;
    constructor(context?: AudioContext);
    private _input;
    get sampleRate(): number;
    set volume(volume: number);
    resume(): Promise<void>;
    close(): Promise<void>;
    write(samples: Float32Array): void;
}
