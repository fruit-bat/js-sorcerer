import MemoryType from './ExidyMemoryType.js';
export default class ExidyMemoryTypes {
    static UserCharacterRam: MemoryType;
    static AsciiCharacterRom: MemoryType;
    static ScreenRam: MemoryType;
    static VideoScratchRam: MemoryType;
    static MonitorRom: MemoryType;
    static RomPack8K: MemoryType;
    static DiskSystemInterface: MemoryType;
    static DiskSystemRom: MemoryType;
    static Ram: MemoryType;
    static None: MemoryType;
    private static _map;
    private static getMap;
    static getType(code: number): MemoryType;
}
