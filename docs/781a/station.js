// The binding is written by P2. A disconnected console has no process
// counters of its own. Old fixed-console media predate the binding word.
export function station(m,i,modern=m.media.files.has(91000)){
  const b=53248+512*i;
  const owner=modern?m.get(b+272):i+1;
  const descriptor=owner?65536+(owner-1)*2176:null;
  const counter=k=>descriptor===null?0:m.get(descriptor+k);
  return {text:m.output[i],reason:1,owner,descriptor,attached:!!m.get(b+272),
    password:!!m.get(b+276),category:counter(4),faults:counter(84),
    dispatches:counter(80),ticks:counter(76)};
}
