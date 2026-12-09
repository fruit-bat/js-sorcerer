'use strict';
import BinaryAjax from './BinaryAjax.js';
export default class ExidyFileBinaryAjax {
    read(url) {
        return BinaryAjax.read(url).then((data) => {
            console.log('Read ' + url);
            return data;
        });
    }
}
//# sourceMappingURL=ExidyFileBinaryAjax.js.map