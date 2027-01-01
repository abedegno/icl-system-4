import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
  const page=await browser.newPage();
  page.setDefaultTimeout(60000);
  page.on('pageerror',e=>console.error(e.message));
  const at=s=>page.locator(s);
  async function idle(){
    await page.waitForFunction(()=>!['Loading RDU…','P2 running'].includes(document.querySelector('#status').textContent));
    assert.equal(await at('#status').textContent(),'P2 idle');
  }
  async function send(a,b=a.replace('42','55'),read=false){
    await at('section input').first().fill(a);
    await at('section input').last().fill(b);
    if(read)await at('#withBatch').check();
    await at(read?'[data-unit=read]':'#both').click();
    await idle();
  }
  await page.goto(process.argv[2]||'http://127.0.0.1:8719/781a-ipl.html?batch');
  await idle();
  if(!await at('#queue').isVisible())await at('#batch summary').click();
  await send('GUEST1','GUEST2');
  for(const s of ['DEMO','EDIT(S)','%BEGIN','WRITE(42,1)','%ENDOFPROGRAM','.'])await send(s);
  await send('IMP(S,O)','IMP(S,O)',true);
  const receipt=await at('#receipt').textContent();
  assert.match(receipt,/Three processes sharing IMP frame/);
  await send('RUN(O)');
  for(const [i,n] of [42,55].entries())assert.match(await at('section pre').nth(i).textContent(),new RegExp(' '+n+'\\nCOMMAND:'));
  await page.reload();
  await idle();
  if(!await at('#queue').isVisible())await at('#batch summary').click();
  assert.match(await at('#queue').textContent(),/GUEST1A.*Output RC 0/);
  await at('[data-unit=print]').click();
  await idle();
  assert.match(await at('#listing').textContent(),/\n 73\n/);
  const download=page.waitForEvent('download');
  await at('[data-unit=punch]').click();
  await idle();
  const {readFileSync}=await import('node:fs');
  const {reader,punch}=await import('./docs/781a/unit-record.js');
  assert.match(reader(readFileSync(await (await download).path())),/WRITE\(73,1\)/);
  await at('[data-unit=release]').click();
  await idle();
  assert.equal(await at('#queue').textContent(),'Queue empty');
  const text=(await at('#cards').inputValue()).replace('73','87');
  await at('#pt').setInputFiles({name:'job.pt',mimeType:'application/octet-stream',buffer:Buffer.from(punch(text+'\n'))});
  await at('[data-unit=tape]').click();
  await idle();
  await at('[data-unit=print]').click();
  await idle();
  assert.match(await at('#listing').textContent(),/\n 87\n/);
  await page.setViewportSize({width:390,height:850});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  console.log(receipt, '· foreground 42 and 55 · background 73 after reload');
}finally{await browser.close();}
