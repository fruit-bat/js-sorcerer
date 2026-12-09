# js-sorcerer

An Exidy Sorcerer emulator written in TypeScript.

Demo: https://fruit-bat.github.io/js-sorcerer/ \
Full UI: https://github.com/fruit-bat/js-sorcerer-ui-3

## Building

Requires Node.js 20.19 or later.

```sh
npm install
npm run build      # dist/ (ES modules + type declarations) and docs/ (demo page)
npm run serve      # demo page at http://localhost:8080 with rebuild on change
npm test           # headless end-to-end tests
```

The tests boot the emulated machine headless under Node and drive it from the
keyboard: monitor, BASIC ROM pack, tape load and save, CP/M boot from disk,
disk writes and snapshots. Media are taken from `../js-sorcerer-ui-3/public`;
tests whose media are missing are skipped.

### Z80 exerciser

`npm run test:zex` runs ZEXDOC and ZEXALL against the CPU core. The `.com`
files are not distributed here; put `zexdoc.com` and `zexall.com` in
`test/zex/`. ZEXDOC passes. ZEXALL fails one group, `bit n,(hl)`, because the
core does not model the hidden MEMPTR register, which leaks into the
undocumented X/Y flags; no Sorcerer software depends on this.

## Using the library

```js
import { ExidySorcerer, ExidyFileBinaryAjax, ExidyBrowserKeyboard } from 'js-sorcerer';

const sorcerer = new ExidySorcerer(new ExidyFileBinaryAjax()); // fetches roms/*.dat
const keyboard = new ExidyBrowserKeyboard(sorcerer.keyboard);

container.appendChild(sorcerer.screenCanvas);
container.addEventListener('keydown', e => { if (keyboard.keyDown(e)) e.preventDefault(); });
container.addEventListener('keyup', e => { if (keyboard.keyUp(e)) e.preventDefault(); });
container.addEventListener('blur', () => keyboard.releaseAll());
sorcerer.run();
```

Keys are mapped by physical position (`KeyboardEvent.code`), following
pico-sorcerer-2: Caps Lock is SHIFT LOCK, Right Alt or F1 is GRAPHIC,
F9 is RUN STOP, F5 is REPEAT, F8 is CLEAR and keypad Enter is LINE FEED.
Monitor commands must be typed in upper case, so turn on SHIFT LOCK.

Sound comes from the parallel port, as on the real machine. Browsers only
allow audio after a user gesture, so from a click handler:

```js
import { ExidyWebAudio } from 'js-sorcerer';
const audio = new ExidyWebAudio();
sorcerer.audioOutput = audio;
audio.resume();
```
