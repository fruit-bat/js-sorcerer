import ExidyFile from './ExidyFile.js';
export default class ExidyFileBinaryAjax implements ExidyFile {
    read(url: string): Promise<Uint8Array>;
}
