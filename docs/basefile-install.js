// Installation job for the reconstructed eager #BCI format. The normal
// guest loader first resolves every descriptor. The second pass below
// moves the resulting static addresses into the two file connections.
import { assemble } from './usercode.js';
import { loader } from './linkage.js';
import { origin } from './imp-object.js';
export const installBase = assemble(` ORG 512
 L 10,INPUT
 MVC ${loader.symbols.get('MAIN')}(4,10),EXIT
 BCR 15,10
INPUT DC F'${origin}'
EXIT BC 15,1024
 ORG 1024
FINISH L 10,INPUT
 L 1,${loader.symbols.get('TABLE')}(10)
 L 2,${loader.symbols.get('INIT')}(10)
 L 3,${loader.symbols.get('INIT') + 12}(10)
 ST 2,800
 ST 3,804
 L 8,792
 SR 8,2
 L 9,796
 SR 9,3
NEXT L 4,0(1)
 LTR 4,4
 BE DONE
 L 5,4(1)
 CLI 3(1),1
 BNE FIXUP
 CR 5,3
 BL ADV
* A private GLA occupies one page including the sixteen-byte header.
 SR 5,3
 A 5,12(1)
 LA 6,4080
 CR 5,6
 BH FAIL
 B ADV
FIXUP EQU *
 CLI 3(1),16
 BE ADV
 CLI 3(1),12
 BE LINK
 CLI 3(1),18
 BE CODE
 CLI 3(1),20
 BE CODE
 CLI 3(1),19
 BE DATA
 CLI 3(1),21
 BNE FAIL
DATA L 6,0(5)
 AR 6,9
 ST 6,0(5)
 B ADV
CODE L 6,0(5)
 AR 6,8
 ST 6,0(5)
 B ADV
LINK L 6,4(5)
 AR 6,9
 ST 6,4(5)
 L 6,0(5)
 CR 6,2
 BL ADV
 AR 6,8
 ST 6,0(5)
 L 6,8(5)
 AR 6,8
 ST 6,8(5)
ADV LA 1,24(1)
 B NEXT
DONE MVI 808,1
FAIL SVC 253`);
