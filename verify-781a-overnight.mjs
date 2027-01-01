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
  await page.goto(process.argv[2]||'http://127.0.0.1:8719/781a-ipl.html?overnight');
  await idle();
  if(!await at('#queue').isVisible())await at('#batch summary').click();
  await send('GUEST1','GUEST2');
  for(const s of ['DEMO','EDIT(S)','%BEGIN','WRITE(42,1)','%ENDOFPROGRAM','.','EDIT(J)','IMP(S,O,.LP)','RUN(O)','.','DETACH(J)','FINDJOB','DESTROY(J)','FLIST','LOGOUT'])await send(s);
  assert.equal((await at('#queue').textContent()).match(/Standard/g)?.length,2);
  await page.reload();
  await idle();
  assert.equal((await at('#queue').textContent()).match(/Standard/g)?.length,2);
  await page.clock.setFixedTime(new Date('2026-07-01T20:00:00Z'));
  await at('#autoShift').check();
  await idle();
  assert.match(await at('#shift').textContent(),/Night/);
  const receipt=await at('#receipt').textContent();
  for(const id of [1,2])assert.ok(receipt.includes('GUEST'+id),receipt);
  assert.equal((await at('#queue').textContent()).match(/Output RC 0/g)?.length,2);
  await at('[data-unit=print]').click();
  await idle();
  assert.match(await at('#listing').textContent(),/RELEASE 9 VERSION 18/);
  await page.reload();
  await idle();
  await send('GUEST1','GUEST2');
  await send('DEMO');
  await send('RUN(O)');
  for(const [i,n] of [42,55].entries())assert.match(await at('section pre').nth(i).textContent(),new RegExp(' '+n+'\\nCOMMAND:'));
  console.log(receipt,'· 21:00 BST · permanent objects returned 42 and 55');
}finally{await browser.close();}
