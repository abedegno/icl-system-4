import { assemble, emasOperations } from './usercode.js';

// P28 and P29, shared by IMPIP and the modular SKIMP command.
export function installResolution(high: Uint8Array, asss: string, minperm: string) {
  const resolution = assemble(
    `RA EQU 15
TIME EQU *+8192
UPERMREF EQU *+4184
PERMGLA EQU *+12288
NTRTAB EQU *+12288
CPE1 EQU *+1500
 USING 0,12
 USING 4096,13
 USING TIME,11
 ORG 112
 B NRES1
 B NREND
 ORG 944
${minperm.split('\n').slice(334, 434).join('\n')}`,
    emasOperations(asss),
  );
  if (resolution.bytes.length > 1320 || high.subarray(944, resolution.bytes.length).some(Boolean))
    throw Error('MINPERM resolution overlay overlaps runtime');
  high.set(resolution.bytes.subarray(112, 120), 112);
  high.set(resolution.bytes.subarray(944), 944);
}
