'use strict';
/**
 * A simple line printer that renders onto continuous-feed "paper" in a DOM element.
 */
export default class ElementPrinter {
    constructor(element) {
        this._oddEven = false;
        this._autoScroll = true;
        this._plain = '';
        this._element = element;
        this.clear();
    }
    readByte() {
        return 0x7f;
    }
    createHole() {
        const hole = document.createElement('div');
        hole.className = 'hole';
        return hole;
    }
    addRow() {
        const row = document.createElement('div');
        row.classList.add('row');
        row.classList.add(this._oddEven ? 'odd' : 'even');
        this._rowElement = document.createElement('pre');
        row.appendChild(this.createHole());
        row.appendChild(this._rowElement);
        row.appendChild(this.createHole());
        this._element.appendChild(row);
        this._oddEven = !this._oddEven;
    }
    clear() {
        this._element.textContent = '';
        this._plain = '';
        for (let i = 0; i < 20; ++i)
            this.addRow();
    }
    setAutoScroll(autoScroll) {
        this._autoScroll = autoScroll;
    }
    writeByte(data) {
        const clock = (data & 0x80) !== 0;
        if (!clock) {
            const char = data & 0x7f;
            const c = String.fromCharCode(char);
            this._plain += c;
            if (char === 0x0a)
                return;
            if (char === 0x0d) {
                this.addRow();
                if (this._autoScroll) {
                    this._element.scrollTop = this._element.scrollHeight;
                }
            }
            else {
                // textContent, not innerHTML: printed characters must never be parsed as markup
                this._rowElement.textContent += c;
            }
        }
    }
    getText() {
        return this._plain;
    }
}
//# sourceMappingURL=ExidyElementPrinter.js.map