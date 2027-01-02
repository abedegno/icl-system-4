import {Admission,timed,check} from './admission.js';
import {compiler,application} from './system.js';
export function native(n,progress=()=>{}){
  const jobs=Array.from({length:n},(_,i)=>compiler(`%begin
%integer i,x
x=${i+1}
%cycle i=1,1,50000
 x=x+1
%repeat
write(x,1)
%endofprogram
`));
  const compile=new Admission(jobs,timed);
  const objects=compile.run();
  progress(compile.report());
  const run=new Admission(objects.map(o=>application(o)),timed);
  const results=run.run().map(Number);
  check(results.every((x,i)=>x===50001+i),'Object output mismatch');
  return {compile:compile.report(),run:run.report(),results};
}
