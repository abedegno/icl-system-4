// Prepare the experimental SRC6 deck before IMP compilation. The guest
// performs all lookups. Keep the packaged loader for other trials intact.
export function fullSearch(source) {
  function change(before, after) {
    if (source.split(before).length !== 2) throw Error('Expected one SRC6 site: '+before);
    source=source.replace(before,()=>after);
  }
  // Existing ENTER pushes onto COMREG(3). Collect the command adapters
  // separately at login so they never appear as loaded user procedures.
  change('%INTEGERFN FIND(', `! Fallback directory for standard commands. Private to this login.
%OWNINTEGER STANDARDS=0
%INTEGERFN FIND(`);
  change(' X=INTEGER(COM+4*K)\n %WHILE X#0',
    ' %IF K=0 %THEN X=STANDARDS %ELSE X=INTEGER(COM+4*K)\n %WHILE X#0');
  const commands=source.match(/ I=ENTER\(3,"MODIFY".*?\n[^]*? I=ENTER\(3,"LIST".*?\n/)[0];
  change(commands,` ! Split off only the command entries. Keep service names active.
 STANDARDS=INTEGER(COM+12)
 INTEGER(COM+12)=0
${commands} I=ENTER(3,"RUN",V,GP,VECTOR475("RUN475",12))
 I=INTEGER(COM+12)
 INTEGER(COM+12)=STANDARDS
 STANDARDS=I
`);
  // SEARCH returns zero for a miss and a negative result for a broken
  // reference. A failed install or stale index must not run a namesake.
  change(' Z=SEARCH(INTEGER(ROOT),K+8,ID)\n %RESULT=0 %IF Z=0',
    ` Z=SEARCH(INTEGER(ROOT),K+8,ID)
 %RESULT=FIND(0,ID) %IF Z=0 %AND K=3
 %RESULT=0 %IF Z=0`);
  // The second pass binds static imports after the closure has loaded.
  change('    X=FIND(3,STRING(P+12))\n    %IF K=12',
    `    X=FIND(3,STRING(P+12))
    X=FIND(0,STRING(P+12)) %IF X=0 %AND K=12
    %IF K=12`);
  return source;
}
