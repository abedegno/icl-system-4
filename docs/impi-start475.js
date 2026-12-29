// Local resident ACP entry for the March package. P2 transfers the file
// and bootstrap into empty activity storage. P1 expands the two sparse
// MINPERM pages before entering the package's own IMP loader.
import { assemble } from './usercode.js?v=838c9f9ba41c';
import { impiRuntime } from './impi-runtime.js?v=faedfba3fade';
import { impiEntry, impiFile } from './impi-load.js?v=af52c94465f3';
import { impiAt } from './terminal-layout.js?v=6d8f951a9ed9';
import { base } from './imp-object.js?v=13a143d520dd';
export const acpAt = 29 * 65536;
const service = (name) => impiRuntime.symbols.get(name);
const boot = assemble(` BALR 9,0
START EQU *
 USING START,9
 L 1,FILE
 L 2,ENDHDR
 L 3,HIGH
 L 4,BOUND
 SR 8,8
NEXT LA 5,4(1)
 CR 5,2
 BH BAD
 MVC HEADER(4),0(1)
 LR 1,5
 LH 6,HEADER
 LH 7,HEADER+2
 LTR 7,7
 BE END
 BL BAD
 CR 6,8
 BL BAD
 LR 8,6
 AR 8,7
 C 8,LIMIT
 BH BAD
 AR 5,7
 CR 5,2
 BH BAD
COPY CR 6,4
 BL LOW
 LR 5,6
 AR 5,3
 MVC 0(1,5),0(1)
 B ADV
LOW MVC 0(1,6),0(1)
ADV LA 6,1(6)
 LA 1,1(1)
 BCT 7,COPY
 B NEXT
END LTR 6,6
 BNE BAD
 MVC 40(4),EXIT
 L 5,STREAM
 CLI 0(5),0
 BE RUN
 L 5,SUPPORT
 MVI ${service('WRMODE') + 3}(5),1
 MVC ${service('INITIAL') + 16}(4,5),FINISH
RUN LM 10,13,LINK
 BR 10
BAD SVC 255
 DS 0F
HEADER DS F
EXIT DC X'0AFD0A02'
FILE DC F'${impiFile + 16}'
ENDHDR DC F'${impiFile + 4368}'
HIGH DC F'${base - 4096}'
BOUND DC F'4096'
LIMIT DC F'8192'
STREAM DC F'${421888 + 9 * 32}'
SUPPORT DC F'393216'
FINISH DC F'${393216 + service('FINISH')}'
LINK DC F'${impiEntry}'
 DC F'32768'
 DC F'${base}'
 DC F'24576'`);
export function installMarch(space) {
    if (boot.bytes.length > 512 || impiRuntime.bytes.length > 4096)
        throw Error('March bootstrap overflow');
    const view = new DataView(space.buffer, space.byteOffset);
    const plan = [
        impiAt, impiFile, 131072,
        acpAt + 512, 12800, boot.bytes.length,
        acpAt + 1024, 393216, impiRuntime.bytes.length,
        acpAt + 8192, 0, 4096,
        acpAt + 8192, base, 4096,
    ];
    plan.forEach((word, i) => view.setUint32(acpAt + 4 * i, word));
    space.set(boot.bytes, acpAt + 512);
    space.set(impiRuntime.bytes, acpAt + 1024);
}
