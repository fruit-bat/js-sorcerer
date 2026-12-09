export default class DropZone {
    private element;
    private handler;
    private stopEvent;
    private handleFiles;
    private handleDrop;
    constructor(element: HTMLElement, handler: (buffer: ArrayBuffer) => void);
}
