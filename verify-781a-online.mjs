import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {tapeRecords} from './docs/tape.js';
import {restore} from './archive/781a/backup.mjs';
import {Cold,format} from './docs/781a/cold.js';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
  const page=await browser.newPage();
  page.setDefaultTimeout(90000);
  const at=s=>page.locator(s);
  const idle=async()=>{
    await page.waitForFunction(()=>!['Loading RDU…','P2 running'].includes(document.querySelector('#status').textContent));
    assert.equal(await at('#status').textContent(),'P2 idle');
  };
  async function send(a,b=a.replace('42','55'),backup){
    await at('section input').first().fill(a);
    await at('section input').last().fill(b);
    if(backup){
      await at('#withUsers').check();
      await at('[data-op='+backup+']').click();
    }else await at('#both').click();
    await idle();
  }
  page.on('pageerror',e=>console.error(e.message));
  await page.goto(process.argv[2]||'http://127.0.0.1:8719/781a-ipl.html?executives');
  await idle();
  await at('#control summary').click();
  await send('GUEST1','GUEST2');
  for(const s of ['DEMO','EDIT(S)','%BEGIN','WRITE(42,1)','%ENDOFPROGRAM','.','CHERISH(S)'])await send(s);
  for(const input of await at('section input').all())await input.fill('IMP(S,O)');
  await at('#both').click();
  await page.waitForFunction(()=>document.querySelector('#status').textContent==='P2 running'&&
    !document.querySelector('[data-op=WEEKLY]').disabled);
  await at('[data-op=WEEKLY]').click();
  await idle();
  assert.match(await at('#typewriter').textContent(),/WEEKLY queued for P2/);
  assert.equal(await at('#reels a').count(),2);
  console.log(await at('#backupReport').textContent());
  for(const s of ['EDIT(S)','%BEGIN','WRITE(77,1)','%ENDOFPROGRAM','.'])await send(s,'FLIST');
  await send('RUN(O)','RUN(O)','DAILY');
  assert.match(await at('section pre').first().textContent(),/ 42\nCOMMAND:$/);
  assert.match(await at('section pre').last().textContent(),/ 55\nCOMMAND:$/);
  console.log(await at('#backupReport').textContent());
  await page.reload();
  await idle();
  if(!await at('#reels').isVisible())await at('#control summary').click();
  assert.equal(await at('#reels a').count(),4);
  const reels=[];
  for(const a of await at('#reels a').all()){
    const next=page.waitForEvent('download');
    await a.click();
    const file=await next;
    console.log(file.suggestedFilename());
    reels.push(tapeRecords(new Uint8Array(readFileSync(await file.path()))));
  }
  const d=format(readFileSync('docs/781a/system.bin'));
  const m=new Cold(restore(restore(d,0,[reels[2],reels[0]]),1,[reels[3],reels[1]]));
  m.lines('GUEST1','GUEST2');m.lines('DEMO','DEMO');
  m.lines('IMP(S,O)','IMP(S,O)');
  assert.deepEqual(m.lines('RUN(O)','RUN(O)'),[' 77\nCOMMAND:',' 55\nCOMMAND:']);
  console.log('Recovered 77 and 55 from four browser tapes');
}finally{await browser.close();}
