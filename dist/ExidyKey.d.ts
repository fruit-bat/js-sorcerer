export default class ExidyKey {
    private _id;
    private _row;
    private _col;
    constructor(id: string, row: number, col: number);
    get id(): string;
    get row(): number;
    get col(): number;
}
