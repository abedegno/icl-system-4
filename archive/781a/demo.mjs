import {compile918} from '../../docs/imp-self.js';
import {System781A,compiler,application} from './system.mjs';
import {pathToFileURL} from 'node:url';

const sum=`%begin
%integer i,s
s=0
%cycle i=1,1,10
 s=s+i
%repeat
write(s,1)
%endofprogram
`;
const echo=`%begin
%integer i
readsymbol(i)
write(i,1)
%endofprogram
`;
const batch=`%begin
%integer i,s
s=0
%cycle i=1,1,500000
 s=s+1
%repeat
write(s,1)
%endofprogram
`;

export function trial(){
  const machine=new System781A([compiler(sum),compiler(echo),
    application(compile918(batch),{batch:true})]);
  const [a,b,count]=machine.run();
  const programs=new System781A([application(a),application(b)]);
  const [total,waiting]=programs.run();
  const [,symbol]=programs.input(2,65);
  return {machine,programs,count,total,waiting,symbol};
}

// Figure 4 prints the destination columns in two groups of ten.
export function movement(matrix){
  const field=n=>String(n).padStart(6);
  const lines=['EMAS 781A RECONSTRUCTION    CATEGORY TABLE MOVEMENT'];
  for(const start of [0,10]){
    lines.push('      TO','FROM'+Array.from({length:10},(_,i)=>field(start+i+1)).join(''));
    matrix.forEach((row,i)=>lines.push(String(i+1).padStart(4)+row.slice(start,start+10).map(field).join('')));
  }
  return lines.join('\n');
}

if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url){
  const {machine,programs,count,total,symbol}=trial();
  console.log('BATCH'+count+'    SUM'+total+'    READSYMBOL(A)'+symbol);
  for(const [name,m] of [['Compilation and batch',machine],['Object execution',programs]]){
    console.log(name);
    console.table(m.workloads.map((_,i)=>m.statistics(i+1)));
    console.log(movement(m.matrix()));
  }
}
