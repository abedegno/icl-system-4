import { images } from './imp-images.js?v=c0b670b686fb';
import { createImp } from './imp.js?v=f5e4be5cbc23';
function unpack(image) {
    return {
        codeEnd: image.codeEnd,
        symbols: new Map(Object.entries(image.symbols)),
        bytes: Uint8Array.from(atob(image.data), (c) => c.charCodeAt(0)),
    };
}
export const examples = images.examples;
export const imp = createImp({ ...unpack(images.compiler), instructions: images.compiler.instructions }, unpack(images.perm), unpack(images.matcher));
