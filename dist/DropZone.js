'use strict';
export default class DropZone {
    stopEvent(e) {
        e.stopPropagation();
        e.preventDefault();
    }
    handleFiles(files) {
        for (let i = 0; i < files.length; i++) {
            files[i].arrayBuffer().then(buffer => this.handler(buffer));
        }
    }
    handleDrop(e) {
        this.stopEvent(e);
        if (e.dataTransfer && e.dataTransfer.files.length > 0) {
            this.handleFiles(e.dataTransfer.files);
        }
    }
    constructor(element, handler) {
        this.handler = handler;
        this.element = element;
        this.element.addEventListener('dragenter', (e) => { this.stopEvent(e); }, false);
        this.element.addEventListener('dragover', (e) => { this.stopEvent(e); }, false);
        this.element.addEventListener('drop', (e) => { this.handleDrop(e); }, false);
    }
}
//# sourceMappingURL=DropZone.js.map