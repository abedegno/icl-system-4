// The build assembles each fixed listing once. In the browser only its
// name is needed to retrieve the corresponding bytes and symbol tables.
import type { assemble } from './usercode.js';
export function systemCode(name: string, source: string): ReturnType<typeof assemble>;
