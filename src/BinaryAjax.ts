'use strict';

export default class BinaryAjax {

    public static read(url: string): Promise<Uint8Array> {
        return fetch(url).then(response => {
            if (!response.ok) {
                throw new Error(`Failed to read ${url}: HTTP ${response.status} ${response.statusText}`);
            }
            return response.arrayBuffer();
        }).then(buffer => new Uint8Array(buffer));
    }
}
