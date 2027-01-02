// EMAS Report 7, PDF page 24 rendered with pdftoppm -scale-to 1350.
// Each line has its own printed 0 and 100 endpoints. Positions estimated
// at tick centres, with no hidden precision or interpolation of the tails.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const trial=JSON.parse(readFileSync(new URL('../residency/results/full.json',import.meta.url)));
const rows=[
 ['editMinutes',329,214,673,[1,2,5,10],[360,479,589,634]],
 ['compileMinutes',153,214,673,[0.5,1,2,3,5],[310,471,598,645,673]],
 ['statements',153,214,673,[50,100,200,500,1000,2500],[338,461,576,621,645,673]],
 ['runMinutes',280,213,671,[0.5,1,2,5,10,16],[291,370,461,598,654,671]],
 ['runCPUSeconds',280,213,671,[1,2,5,10,20,120],[378,443,506,607,634,671]]
];
export function distribution([name,n,zero,end,limits,ticks]){
 let prior=0;
 const bins=ticks.map((x,i)=>{
  const fraction=(x-zero)/(end-zero);
  const cumulative=Math.round(n*fraction);
  const count=cumulative-prior;
  assert.ok(count>0&&fraction<=1);
  prior=cumulative;
  return {through:limits[i],percent:+(100*fraction).toFixed(1),count};
 });
 return {name,n,bins,aboveLast:n-prior};
}
export const histograms=rows.map(distribution);
const total=51*60;
const classes=['edit','compile','run','other'].map((name,i)=>{
 const count=trial.mix[i],estimate=total*[8,24,61,7][i]/100;
 const actual=trial.byCommand[i][1]/1e9;
 return {name,count,estimate,perCommand:estimate/count,actual,ratio:estimate/actual};
});
assert.equal(classes.reduce((s,c)=>s+c.count,0),1652);
assert.equal(classes.reduce((s,c)=>s+c.estimate,0),total);
assert.equal(total/7200,0.425);
assert.equal((total/1652).toFixed(2),'1.85');
export const report={histograms,classes,seconds:total,ratio:total*1e9/trial.ns[1]};
