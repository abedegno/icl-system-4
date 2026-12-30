import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {decode,ppByte,punchStrip} from './archive/dcap/decode.mjs';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 const p=await browser.newPage();
 p.setDefaultTimeout(150000);
 p.on('pageerror',e=>console.error(e.message.slice(0,300)));
 p.on('dialog',d=>d.accept());
 const el=s=>p.locator(s);
 const wait=async state=>{
   await p.waitForFunction(state=>[state,'Machine stopped'].includes(document.querySelector('#state').textContent)||document.querySelector('#state').textContent.includes('paused'),state);
   console.log(await el('#state').textContent(),await el('#summary').textContent(),await el('#note').textContent(),(await el('#paper').textContent()).slice(-110));
   assert.equal(await el('#state').textContent(),state);
 };
 const download=async name=>{
   const event=p.waitForEvent('download');
   await p.getByRole('button',{name,exact:true}).click();
   return (await event).path();
 };
 const result=async()=>{
   await wait('Logged off');
   assert.equal(await el('svg line').count(),21);
   assert.equal(await el('circle').count(),33);
   assert.match(await el('#summary').textContent(),/21 wires · 12 nets · 871 tape bytes · 0 warnings/);
   for(let i=0;i<21;i++){
     await el('td button').nth(i).click();
     assert.equal(await el('line.chosen').count(),1);
   }
   await el('#all').click();
   await el('#next').click();
   return readFileSync(await download('Paper tape'));
 };
 await p.goto(process.argv[2]||new URL('docs/dcap-terminal.html',import.meta.url).href);
 await wait('Waiting for input');
 assert.equal(await el('svg line').count(),0);
 await el('#run').click();
 const original=await result();
 assert.deepEqual(original,readFileSync('docs/dcap/demult2.tap'));
 assert.match(await el('#detail').textContent(),/E → A1.1/);
 const listing=readFileSync(await download('Listing'),'latin1');
 const wires=decode(original,listing);
 assert.equal(wires.length,21);
 const alter=(a,b)=>Buffer.from(original.toString('ascii').replace(a,b));
 assert.throws(()=>decode(original.subarray(0,-2),listing),/Incomplete tape/);
 assert.throws(()=>decode(alter('M68','M67'),listing),/Missing second post/);
 assert.throws(()=>decode(alter('N0001M02','N0001M03'),listing),/Length mismatch/);
 assert.throws(()=>decode(alter('N0002','N0001'),listing),/No unique listing entry/);
 await el('#start').click();
 // Horizontal and vertical SVG segments have zero-area bounding boxes.
 const visible=()=>el('svg line').evaluateAll(lines=>lines.filter(l=>
   getComputedStyle(l).visibility==='visible' && l.getTotalLength()>0).length);
 const schedule=readFileSync('docs/dcap/wires.csv','utf8').trim().split('\n').slice(1);
 assert.equal(schedule.length,wires.length);
 assert.equal(await visible(),0);
 assert.match(await el('#position').textContent(),/ZERO/);
 assert.equal(await el('#counter').textContent(),'Byte 8 / 871');
 await el('#punch summary').click();
 assert.match(await el('#compare').textContent(),/CR · .PP 8D · .BPP 0D/);
 assert.match(await el('#difference').textContent(),/^300 of 871/);
 // Track 8 is punched on the .PP strip only. Feed is present on both.
 assert.deepEqual(await el('#holes').evaluate(canvas=>{
   const c=canvas.getContext('2d');
   return [110,211].flatMap(y=>[202,570].map(x=>c.getImageData(x,y,1,1).data[0]));
 }),[18,18,18,255]);
 await el('#row').press('Home');
 assert.match(await el('#compare').textContent(),/^Row 1 · S/);
 assert.equal(await el('#counter').textContent(),'Byte 8 / 871');
 await el('#byte').click();
 assert.equal(await el('#row').inputValue(),'9');
 await el('#punch summary').click();
 assert.equal(await el('#bits').textContent(),'0x4E · 01001110');
 assert.equal(await el('#strip .head').textContent(),'N');
 assert.equal(await el('svg path').getAttribute('transform'),'translate(42 540)');
 await p.setViewportSize({width:390,height:844});
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await p.setViewportSize({width:1280,height:800});
 for(const [i,w] of wires.entries()){
   await el('#advance').click();
   assert.equal(await visible(),i);
   const [id,,,,,a,b,x,y,u,v]=schedule[i].trim().split(',');
   assert.equal(w.id,id);
   assert.ok((await el('#position').textContent()).includes(a));
   assert.equal(await el('svg path').getAttribute('transform'),'translate('+(42+Number(x))+' '+(540-y)+')');
   await el('#advance').click();
   assert.equal(await visible(),i);
   assert.ok((await el('#position').textContent()).includes(b));
   assert.equal(await el('svg path').getAttribute('transform'),'translate('+(42+Number(u))+' '+(540-v)+')');
 }
 await el('#advance').click();
 assert.equal(await el('#counter').textContent(),'Byte 871 / 871');
 assert.ok(await el('#byte').isDisabled());
 assert.match(await el('#position').textContent(),/End of tape · 21 wires/);
 await el('#start').click();
 assert.equal(await visible(),0);
 await el('#leave').click();
 assert.equal(await visible(),21);
 async function punch(mode,source){
   await p.getByRole('button',{name:'Queue '+mode,exact:true}).click();
   await wait('Logged off');
   assert.match(await el('#route').textContent(),/bytes queued on disc/);
   assert.equal(await el('svg line').count(),0);
   if(mode==='.PP'){
     const queued=await download('Save disc');
     await el('#file').setInputFiles(queued);
     await wait('Waiting for input');
     await el('#line').fill('QUIT');await el('#line').press('Enter');
     await wait('Logged off');
   }
   await p.getByRole('button',{name:'Process queued job'}).click();
   await wait('Logged off');
   assert.match(await el('#route').textContent(),/871 rows verified/);
   const expected=mode==='.PP'?source.map(ppByte):source;
   assert.ok(readFileSync(await download('Punched bytes')).equals(expected));
   assert.equal(readFileSync(await download('Hole pattern'),'ascii'),punchStrip(expected));
   await el('#start').click();
   await el('#advance').click();
   assert.ok((await el('#position').textContent()).includes(mode==='.PP'?'E ·':'D ·'));
   console.log(mode,'guest queue, punch and strip readback passed');
 }
 const saved=await download('Save disc');
 await punch('.PP',original);
 await el('#edit').click();
 const text=await el('#source').inputValue();
 await el('#source').fill(text.replace('A(5)<-A0','A(4)<-A0'));
 await el('#submit').click();
 const changed=await result();
 assert.ok(!changed.equals(original));
 assert.throws(()=>decode(changed,listing),/Tape and board disagree/);
 assert.match(changed.toString(),/N0001M02X\+0000Y\+0150/);
 assert.match(await el('#detail').textContent(),/D → A1.1/);
 assert.match(await el('#paper').textContent(),/NEW\(CIRCUIT\)/);
 await p.setViewportSize({width:390,height:844});
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await punch('.BPP',changed);
 await el('#file').setInputFiles(saved);
 await wait('Waiting for input');
 await el('#line').fill('QUIT');await el('#line').press('Enter');
 assert.deepEqual(await result(),original);
 console.log('Original, changed input, saved disc and mobile layout passed');
}finally{await browser.close()}
