export const SECTORS_PER_TRACK = 16;
export const NUMBER_OF_TRACKS = 77;
export const BYTES_PER_SECTOR = 256 + 14;
export const DISK_SIZE_BYTES = NUMBER_OF_TRACKS * SECTORS_PER_TRACK * BYTES_PER_SECTOR;
// Number of disk ticks (sectors passing under the head) a drive stays active
// after it was last accessed.
export const ACTIVE_FOR_TICKS = 1600;
//# sourceMappingURL=ExidyDiskConsts.js.map