import Centronics from './ExidyCentronics.js';
/**
 * A simple line printer that renders onto continuous-feed "paper" in a DOM element.
 */
export default class ElementPrinter implements Centronics {
    private _element;
    private _rowElement;
    private _oddEven;
    private _autoScroll;
    private _plain;
    constructor(element: HTMLElement);
    readByte(): number;
    private createHole;
    private addRow;
    clear(): void;
    setAutoScroll(autoScroll: boolean): void;
    writeByte(data: number): void;
    getText(): string;
}
