// Synthetic marginals from Report 7. No historical session ordering survives here.
import deck from './deck.js';
export function scripts(seed=781){
  const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  function shuffle(a){
    for(let i=a.length-1;i>0;i--){
      const j=Math.floor(random()*(i+1));
      [a[i],a[j]]=[a[j],a[i]];
    }
    return a;
  }
  const columns=deck.hist.map(h=>{
    const a=[];
    let low=0;
    for(const {through,count} of h.bins){
      const mid=(low+through)/2;
      a.push(...Array(count).fill(h.name==='statements'?Math.ceil(mid):mid));
      low=through;
    }
    a.push(...Array(h.aboveLast).fill(low+1));
    return a;
  });
  const [edit,compile,size,run,cpu]=columns;
  shuffle(size);
  // Couple the two execution ranks to keep CPU below elapsed time.
  const records=[
    ...edit.map(minutes=>({key:'E',minutes})),
    ...compile.map((minutes,i)=>({key:'C',minutes,statements:size[i]})),
    ...run.map((minutes,i)=>({key:'R',minutes,cpu:cpu[i]})),
    ...Array.from({length:890},()=>({key:'O',minutes:0}))
  ];
  shuffle(records);
  records.forEach((r,i)=>{
    r.inLines=3+i%2;r.outLines=9-i%2;
    r.input=43;r.output=327;
    r.think=12;r.type=4.3;r.print=32.7;
    r.duration=Math.max(r.minutes*60,r.think+r.type+r.print);
  });
  const users=Array.from({length:136},(_,i)=>({id:i+1,load:0,commands:[]}));
  for(const r of records.sort((a,b)=>b.duration-a.duration)){
    const u=users.reduce((a,b)=>a.load<=b.load?a:b);
    u.commands.push(r);u.load+=r.duration;
  }
  for(const u of users){
    let t=0;
    for(const r of shuffle(u.commands)){
      r.at=t+r.think+r.type;
      t+=r.duration;
    }
  }
  return [users.slice(0,28),...Array.from({length:4},(_,i)=>users.slice(28+27*i,55+27*i))];
}
