import ExidySorcerer from './ExidySorcerer.js';
import ExidyFile from './ExidyFile.js';
import ExidyFileBinaryAjax from './ExidyFileBinaryAjax.js';
import BrowserKeyboard from './ExidyBrowserKeyboard.js';
import ElementPrinter from './ExidyElementPrinter.js';

const screenContainer = <HTMLDivElement>document.getElementById('exidy-screen-container');
const printerPaper = <HTMLElement>document.getElementById('exidyPaper');

const exidyFile : ExidyFile = new ExidyFileBinaryAjax();

const exidySorcerer = new ExidySorcerer(exidyFile);
const keyboard = new BrowserKeyboard(exidySorcerer.keyboard);

screenContainer.appendChild(exidySorcerer.screenCanvas);

//exidySorcerer.load('galx.snp');
//exidySorcerer.loadRomPack('Exidy Standard Basic Ver 1.0 (1978).ROM');
//exidySorcerer.loadDisk(0, 'disk1.dsk');
//exidySorcerer.loadTape(0, 'chomp.tape');

screenContainer.addEventListener('keydown', (event) => {
	if (keyboard.keyDown(event)) {
		event.stopPropagation();
		event.preventDefault();
	}
});

screenContainer.addEventListener('keyup', (event) => {
	if (keyboard.keyUp(event)) {
		event.stopPropagation();
		event.preventDefault();
	}
});

screenContainer.addEventListener('blur', () => keyboard.releaseAll());

const printer = new ElementPrinter(printerPaper);

//exidySorcerer.centronics = printer;

exidySorcerer.run();
screenContainer.focus();
