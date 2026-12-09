'use strict';
const MAX_LATENCY_SECONDS = 0.25;
const START_LATENCY_SECONDS = 0.05;
/**
 * Plays emulator sound through the Web Audio API.
 *
 * Browsers only allow audio to start after a user gesture, so create (or
 * resume()) this from a click or key handler.
 */
export default class ExidyWebAudio {
    constructor(context = new AudioContext()) {
        this._nextTime = 0;
        this._context = context;
        // The Sorcerer's parallel port has a DC offset; filter it out
        const highpass = context.createBiquadFilter();
        highpass.type = 'highpass';
        highpass.frequency.value = 20;
        this._gain = context.createGain();
        this._gain.gain.value = 0.25;
        highpass.connect(this._gain);
        this._gain.connect(context.destination);
        this._input = highpass;
    }
    get sampleRate() {
        return this._context.sampleRate;
    }
    set volume(volume) {
        this._gain.gain.value = volume;
    }
    resume() {
        return this._context.resume();
    }
    close() {
        return this._context.close();
    }
    write(samples) {
        if (this._context.state !== 'running' || samples.length === 0)
            return;
        const now = this._context.currentTime;
        if (this._nextTime < now) {
            this._nextTime = now + START_LATENCY_SECONDS;
        }
        if (this._nextTime - now > MAX_LATENCY_SECONDS) {
            // Running faster than real time; drop audio rather than lag behind
            return;
        }
        const buffer = this._context.createBuffer(1, samples.length, this._context.sampleRate);
        buffer.getChannelData(0).set(samples);
        const source = this._context.createBufferSource();
        source.buffer = buffer;
        source.connect(this._input);
        source.start(this._nextTime);
        this._nextTime += buffer.duration;
    }
}
//# sourceMappingURL=ExidyWebAudio.js.map