import { images } from './imp-images.js';
import { createImp } from './imp.js';

function unpack(image: { codeEnd: number; symbols: Record<string, number>; data: string }) {
  return {
    codeEnd: image.codeEnd,
    symbols: new Map(Object.entries(image.symbols)),
    bytes: Uint8Array.from(atob(image.data), (c) => c.charCodeAt(0)),
  };
}
export const examples = images.examples;
export const imp = createImp(
  { ...unpack(images.compiler), instructions: images.compiler.instructions },
  unpack(images.perm),
  unpack(images.matcher),
);
