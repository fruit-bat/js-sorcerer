export default class ExidyBytes {
    static set2lm(data: Uint8Array, address: number, value: number): void;
    static set2ml(data: Uint8Array, address: number, value: number): void;
    static set4lm(data: Uint8Array, address: number, value: number): void;
    static set4ml(data: Uint8Array, address: number, value: number): void;
    static get2lm(data: Uint8Array, address: number): number;
    static get2ml(data: Uint8Array, address: number): number;
    static get4lm(data: Uint8Array, address: number): number;
    static get4ml(data: Uint8Array, address: number): number;
}
