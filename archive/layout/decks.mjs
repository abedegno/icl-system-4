import {sources} from '../pdp16/sources.mjs';
export const dir='build/toal78/layout';
export const decks=()=>sources('build/fep78/archweb/ecslib/emas-2900',process.argv.includes('--fetch'),
  ['LPD','PDP16PD','ISKIMPPD']);
export const objects={HOBJ:'lpd_hlayouts',POBJ:'lpd_pls',QOBJ:'lpd_qls',REDOBJ:'pdp16pd_reduces',ISKOBJ:'iskimppd_iskimps'};
export const inputs={HLAYDCLS:'lpd_hlaydcls',JLAYDCLS:'lpd_jlaydcls',ARTHMANS:'pdp16pd_arthmans',
  LDOCLS:'lpd_ldocls',LAYUPLS:'lpd_layupls',SIMPS:'pdp16pd_simps',ARTHPS:'pdp16pd_arthps'};

// A name for the reconstructed optional phrase. REDUCE encodes its position,
// not its spelling. ARTHUR line 1549 documents the tokens and tests for 2.
export function inferredGrammar(source){
  return source.replace("(LOCATION) (ASSOP) (EXPRN) (AND'):",
    "(LOCATION) (ASSOP) (EXPRN) (AND') (SAVE'):")
    .replace('P(SIZE)',"P(SAVE')\n      '%AND%SAVE%OVF' <2>:\n      <0>;\n\nP(SIZE)");
}
