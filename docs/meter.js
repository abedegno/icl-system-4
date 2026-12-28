// Director's private snapshot, immediately after its twelve extent slots.
import { extentTable } from './storage.js?v=9d563c640ef7';
export const meterAt = extentTable + 12 * 24 + 4; // Align the FPR4 pair at meterAt + 4.
// Nanoseconds. Whitfield & Wight, Computer Journal 16(4), Table 1.
// Interpolate multiple transfers around the published samples. The
// intercepts and the RR/RX fallbacks are estimates, not cycle counts.
export function instructionNs(op, operand) {
    switch (op) {
        case 0x18:
            return 800;
        case 0x58:
            return 1650;
        case 0x50:
            return 1360;
        case 0x90:
        case 0x98:
            return 1250 + 610 * (1 + (((operand & 15) - (operand >> 4)) & 15));
        case 0x5a:
            return 1930;
        case 0x1a:
            return 1090;
        case 0x1c:
            return 5450;
        case 0xd2:
            return 1650 + (operand + 1) * 652.5;
        case 0x05:
            return 1790;
        case 0x47:
            return 1555;
        case 0x07:
            return 1310;
        case 0x2a:
            return 3220;
        case 0x2c:
            return 11040;
        default:
            return op < 0x40 ? 1090 : 1650;
    }
}
