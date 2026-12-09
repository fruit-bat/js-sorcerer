import Input from './ExidyInput.js';
import Output from './ExidyOutput.js';
import Centronics from './ExidyCentronics.js';
export default class CentronicsSystem implements Input, Output {
    private _device;
    set device(device: Centronics);
    readByte(address: number): number;
    writeByte(address: number, data: number): void;
}
