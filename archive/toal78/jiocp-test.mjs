// Source slices shared by the isolated fixture and the paged guest test.
// Keep the archived IMP and its original machine-specific alternatives intact.
import {readFileSync} from 'node:fs';
const archive=readFileSync('archive/toal78/jiocp01s.imp');
const lines=archive.toString('ascii').split('\n');
const part=(a,b)=>lines.slice(a-1,b).join('\n')+'\n';
export const tables=part(1,18);
export const body=part(1790,1867).replace('%SYSTEMINTEGERFN','%INTEGERFN')+
  part(1868,1872).replace(/^!/gm,' ')+part(1884,1907)+
  part(1908,1911).replace(/^!/gm,' ')+part(1917,1925)+
  part(1947,2048)+'%ENDOFPROGRAM\n';
