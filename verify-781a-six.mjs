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
  const url=process.argv.slice(2).find(a=>!a.startsWith('--'))||'http://127.0.0.1:8719/781a-ipl.html';
  const prefix=process.argv.includes('--day')?'?day&six=':'?six=';
  await page.goto(url+prefix+'1976');
  await idle();
  for(let i=1;i<=6;i+=2){
    await send('GUEST'+i,'GUEST'+(i+1));
    for(const s of ['DEMO','EDIT(S)','%BEGIN','WRITE(42,1)','%ENDOFPROGRAM','.','EDIT(J)','PROJECT(A9)','IMP(S,O)','RUN(O)','.','DETACH(J)','STOP'])await send(s);
  }
  assert.equal((await at('#queue').textContent()).match(/Standard/g)?.length,6);
  await page.reload();
  await idle();
  await at('[data-unit=night]').click();
  await idle();
  const receipt=await at('#receipt').textContent();
  for(let i=1;i<=6;i++)assert.ok(receipt.includes('GUEST'+i),receipt);
  assert.equal((await at('#queue').textContent()).match(/Output RC 0/g)?.length,6);
  assert.equal((await at('#journal').textContent()).match(/A9/g)?.length,6);
  await page.reload();
  await idle();
  await send('GUEST5','GUEST6');
  await send('DEMO');
  await send('RUN(O)');
  for(const [i,n] of [42,55].entries())assert.match(await at('section pre').nth(i).textContent(),new RegExp(' '+n+'\\nCOMMAND:'));
  await page.goto(url+prefix+'1972');
  await idle();
  assert.equal(await at('#queue').textContent(),'Queue empty');
  await at('[data-hour="2"]').click();
  await idle();
  assert.match(await at('#shift').textContent(),/0.6/);
  await send('GUEST1','GUEST6');
  await send('DEMO');
  await send('METER');
  assert.match(await at('section pre').first().textContent(),/FILE PAGES=0\nR=0.6/);
  await page.setViewportSize({width:390,height:850});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  console.log(receipt,'· six accounts · 1972 meter and independent discs verified');
}finally{await browser.close();}
