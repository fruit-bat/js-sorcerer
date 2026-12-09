'use strict';

export default class DropZone {

    private element: HTMLElement;
    private handler: (buffer: ArrayBuffer) => void;

    private stopEvent(e: Event) {
        e.stopPropagation();
        e.preventDefault();
    }

    private handleFiles(files: FileList) {
        for (let i = 0; i < files.length; i++) {
            files[i].arrayBuffer().then(buffer => this.handler(buffer));
        }
    }

    private handleDrop(e: DragEvent) {
        this.stopEvent(e);
        if (e.dataTransfer && e.dataTransfer.files.length > 0) {
            this.handleFiles(e.dataTransfer.files);
        }
    }

    public constructor(
        element: HTMLElement,
        handler: (buffer: ArrayBuffer) => void ) {

        this.handler = handler;
        this.element = element;
        this.element.addEventListener('dragenter', (e) => { this.stopEvent(e); }, false);
        this.element.addEventListener('dragover', (e) => { this.stopEvent(e); }, false);
        this.element.addEventListener('drop', (e) => { this.handleDrop(e); }, false);
    }
}
