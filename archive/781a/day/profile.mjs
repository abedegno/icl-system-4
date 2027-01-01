// Local IMP decks. Order matters for declaration scope and guest linkage.
const parts = {
  p2: ['day/roles','day/map','cold/resume','day/locks','day/boot'],
  files: ['six/space'],
  unit: ['cold/punch','six/account','six/clock','six/output','six/admit','day/job','day/bind'],
  base: ['cold/printer','cold/window','cold/batch-read','cold/link','cold/batch',
         'cold/owner-input','six/commands','cold/rename','cold/archive-commands'],
  tapes: []
};
export function decks(read) {
  function get(name) {
    const s=read('../'+name+'.imp');
    if(!s.trim())throw Error('Empty component '+name);
    return s;
  }
  return Object.fromEntries(Object.entries(parts).map(([name,required])=>{
    let index=0;
    const text=get('day/'+name).replace(/^! INCLUDE (.+)\.imp\n/gm,(_,path)=>{
      if(path!==required[index++])throw Error('Unexpected component '+path+' in '+name);
      return get(path);
    });
    if(index!==required.length||text.includes('! INCLUDE'))throw Error('Incomplete deck '+name);
    return [name,text];
  }));
}
