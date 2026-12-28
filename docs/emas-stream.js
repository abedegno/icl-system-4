// June 1974 Edinburgh IMP Language Manual, pp 10.4 and 15.1–2.
// R12 addresses the service. LAST holds the exclusive raw end.
// Caller supplies FAIL and space for a result no larger than its input.
export const reconstruct = `* Edinburgh IMP Language Manual (June 1974), line reconstruction.
* R8 raw cursor, R9 result cursor, R10 start of current line.
* No edits to the raw file. Only the input view loses right padding.
REBUILD LR 10,9
 SR 7,7
NEXT C 8,LAST
 BNL DONE
 CLI 0(8),10
 BE EOL
 LA 7,1(7)
 C 7,RIGHT
 BH ADVRAW
 C 7,LEFT
 BL ADVRAW
 CLI 0(8),25
 BE DONE
 CLI 0(8),26
 BE FAIL
 CLI 0(8),32
 BL ADVRAW
 CLI 0(8),96
 BE ADVRAW
 CLI 0(8),123
 BE ADVRAW
 CLI 0(8),125
 BE ADVRAW
 CLI 0(8),127
 BNL ADVRAW
 CLI 0(8),34
 BE ERASE
 MVC 0(1,9),0(8)
 LA 9,1(9)
ADVRAW LA 8,1(8)
 B NEXT
ERASE CR 9,10
 BE ADVRAW
 BCTR 9,0
 B ADVRAW
EOL BAL 2,TRIM
 MVI 0(9),10
 LA 9,1(9)
 LA 8,1(8)
 B REBUILD
DONE BAL 2,TRIM
 BR 14
TRIM CR 9,10
 BCR 8,2
 BCTR 9,0
 CLI 0(9),32
 BE TRIM
 LA 9,1(9)
 BR 2
LEFT DC F'1'
RIGHT DC F'80'`;
// A limited general IMP stream environment, independent of SKIMP syntax.
// One named input file, one named output file and terminal output.
// Each input line is reconstructed on first symbolic access. READCH
// goes directly to the byte cursor. Switching output flushes the record.
import { compileArchive, start } from './imp-self.js?v=10955a35fd7b';
import { base, gla } from './imp-object.js?v=13a143d520dd';
import { systemCode } from './system-code.js?v=70edeccfd049';
import { assemble } from './usercode.js?v=838c9f9ba41c';
const support = 524288, raw = 3000000, print = 6100000, file = 4000000;
export const drainOutput = `DRAIN L 8,BEGIN
 L 9,0(7)
 SR 10,10
MORE C 8,3400
 BNL SAVED
 C 9,4(7)
 BNL FAIL
 CLI 0(8),10
 BE ENDLINE
 CLI 0(8),12
 BE ENDLINE
 C 10,OUTM+4
 BL COLUMN
 MVI 0(9),10
 LA 9,1(9)
 SR 10,10
 B MORE
COLUMN LA 10,1(10)
 C 10,OUTM
 BNL COPY
 MVI 0(9),32
 LA 9,1(9)
 B MORE
ENDLINE SR 10,10
COPY MVC 0(1,9),0(8)
 LA 8,1(8)
 LA 9,1(9)
 B MORE
SAVED ST 9,0(7)
 BR 14`;
const library = systemCode('emasStream', ` USING 0,12
${reconstruct}
BACK LM 7,14,28(11)
 BR 15
FAIL SVC 255
EOF SVC 255
ACTIVE SVC 255
DEFINE CLC 64(15,11),SRC
 BNE TRYOUT
 MVI INDEF,1
 B BACK
TRYOUT CLC 64(16,11),DEST
 BNE FAIL
 MVI OUTDEF,1
 B BACK
SRC DC X'0E53545245414D30312C494E505554'
DEST DC X'0F53545245414D30322C4F5554505554'
INDEF DS C
OUTDEF DS C
CURIN DS C
CUROUT DS C
FIRST DC F'${raw}'
CUR DC F'${raw}'
BOUND DS F
LAST DS F
POS DS F
LIMIT DS F
DEFAULTS DC F'1'
 DC F'80'
TTY DC F'${print}'
 DC F'${print + 65536}'
OUT DC F'${file}'
 DC F'${file + 65536}'
NEWOUT DC F'${file}'
OUTM DC F'1'
 DC F'80'
BEGIN DC F'6000000'
IOCP L 7,64(11)
 LA 8,8
 CR 7,8
 BE SELECT
 LA 8,9
 CR 7,8
 BE SWITCH
 LA 8,3
 CR 7,8
 BE PRINT
 LA 8,5
 CR 7,8
 BE PUT
 CLI CURIN,1
 BNE FAIL
 LA 8,4
 CR 7,8
 BE BYTES
 LA 8,18
 CR 7,8
 BE BYTES
 LA 8,2
 CR 7,8
 BH FAIL
 MVC OP(4),64(11)
 L 8,POS
 C 8,LIMIT
 BL TAKE
 L 8,CUR
 C 8,BOUND
 BNL EOF
 LR 9,8
FIND CLI 0(9),25
 BE EOF
 CLI 0(9),10
 BE FOUND
 LA 9,1(9)
 C 9,BOUND
 BL FIND
 B ENDREC
FOUND LA 9,1(9)
ENDREC ST 9,CUR
 ST 9,LAST
 LA 9,LINE
 BAL 14,REBUILD
 ST 9,LIMIT
 LA 8,LINE
 ST 8,POS
 CR 8,9
 BNL EOF
TAKE SR 1,1
 IC 1,0(8)
 CLI OP+3,2
 BE BACK
 LA 8,1(8)
 ST 8,POS
 B BACK
OP DS F
BYTES L 8,POS
 C 8,LIMIT
 BL FAIL
 L 8,CUR
 C 8,BOUND
 BNL EOF
 SR 1,1
 IC 1,0(8)
 CLI 67(11),18
 BE BACK
 LA 8,1(8)
 ST 8,CUR
 B BACK
SELECT XC POS(8),POS
 MVC LEFT(8),DEFAULTS
 CLI 71(11),0
 BE IDLE
 CLI 71(11),1
 BNE FAIL
 CLI INDEF,1
 BNE FAIL
 MVI CURIN,1
 B BACK
IDLE MVI CURIN,0
 B BACK
CLOSE CLI 67(11),1
 BNE CLOSEOUT
 CLI CURIN,1
 BE ACTIVE
 MVC CUR(4),FIRST
 B BACK
CLOSEOUT CLI 67(11),2
 BNE FAIL
 CLI CUROUT,2
 BE ACTIVE
 MVI RESET,1
 B BACK
RESET DS C
MARGINS L 7,68(11)
 LTR 7,7
 BC 12,FAIL
 C 7,72(11)
 BH FAIL
 L 7,72(11)
 CLI 67(11),1
 BNE OSET
 CLI CURIN,1
 BNE FAIL
 LA 8,160
 CR 7,8
 BH FAIL
 MVC LEFT(8),68(11)
 B BACK
OSET CLI 67(11),2
 BNE FAIL
 CLI CUROUT,2
 BNE FAIL
 LA 8,132
 CR 7,8
 BH FAIL
 MVC OUTM(8),68(11)
 B BACK
PRINT NI 71(11),127
PUT L 8,3400
 C 8,3404
 BNL FAIL
 MVC 0(1,8),71(11)
 LA 8,1(8)
 ST 8,3400
 B BACK
SWITCH L 8,3400
 C 8,BEGIN
 BE DONEOUT
 BCTR 8,0
 CLI 0(8),10
 BE DONEOUT
 CLI 0(8),12
 BE DONEOUT
 LA 8,1(8)
 C 8,3404
 BNL FAIL
 MVI 0(8),10
 LA 8,1(8)
 ST 8,3400
DONEOUT BAL 14,SAVE
 CLI 71(11),0
 BE TERMINAL
 CLI 71(11),2
 BNE FAIL
 CLI OUTDEF,1
 BNE FAIL
 CLI RESET,1
 BNE RESUME
 MVC OUT(4),NEWOUT
 MVI RESET,0
RESUME B SET
TERMINAL EQU *
SET MVC 3400(4),BEGIN
 MVC CUROUT(1),71(11)
 MVC OUTM(8),DEFAULTS
 B BACK
* Drain the common MINPERM output area through the selected margins.
SAVE LA 7,TTY
 CLI CUROUT,0
 BE DRAIN
 LA 7,OUT
${drainOutput}
EXIT BAL 14,SAVE
 B 40
LINE DS 161C`);
export function runCharacterStreams(source, input) {
    if (input.length > 65536)
        throw Error('Input exceeds one segment');
    const obj = compileArchive(source);
    const services = new Map([['S#IOCP', 'IOCP'], ['DEFINE', 'DEFINE'], ['SETMARGI', 'MARGINS'], ['CLOSESTR', 'CLOSE']]);
    const { cpu, v } = start(obj, 8388608, new Map([...services.keys()].map(k => [k, 0])));
    const at = (key) => support + library.symbols.get(key);
    for (const link of obj.links) {
        const label = services.get(link.name);
        if (link.kind !== 12 || !label)
            continue;
        v.setUint32(gla + link.offset, support);
        v.setUint32(gla + link.offset + 8, at(label));
    }
    const m = cpu.memory;
    m.set(library.bytes, support);
    m.set(input, raw);
    v.setUint32(at('BOUND'), raw + input.length);
    v.setUint32(3404, print + 65536);
    v.setUint32(base + 24, 0x47f00000 + 3800);
    v.setUint32(3796, support);
    m.set(assemble(' L 12,3796\n BC 15,' + library.symbols.get('EXIT') + '(12)').bytes, 3800);
    const eof = at('EOF'), fail = at('FAIL'), active = at('ACTIVE');
    while (!cpu.done) {
        if (cpu.steps > 10000000)
            throw Error('Stream instruction limit');
        if (cpu.pc === eof)
            throw Error('9 INPUT ENDED');
        if (cpu.pc === active)
            throw Error('Cannot close selected stream');
        if (cpu.pc === fail || cpu.pc === base + 1500)
            throw Error('Unsupported stream request or output exceeded');
        cpu.step();
    }
    return { output: m.slice(file, v.getUint32(at('OUT'))), terminal: m.slice(print, v.getUint32(at('TTY'))) };
}
