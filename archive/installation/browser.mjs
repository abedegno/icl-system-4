import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
  const context=await browser.newContext();const page=await context.newPage();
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
  await page.goto(url+'?installation&day&six=1976');
  await idle();
  assert.match(await at('#loginHelp').textContent(),/Experimental/);
  await send('GUEST1','GUEST4');
  for(const s of ['DEMO','EDIT(S)','%BEGIN','WRITE(42,1)','%ENDOFPROGRAM','.','IMP(S,O)','RUN(O)'])await send(s);
  for(const round of [1,2]){
    for(const [i,n] of [42,55].entries())assert.match(await at('section pre').nth(i).textContent(),new RegExp(' '+n+'\\s+COMMAND:'));
    await send('LOGOUT');
    console.log('Both programs verified',round);
    if(round===2)break;
    await page.reload();
    await idle();
    await send('GUEST1','GUEST4');
    await send('DEMO');
    await send('RUN(O)');
  }
  await send('GUEST1','GUEST4');
  await send('DEMO');
  const inputs=at('section input');
  await inputs.last().fill('PARTTEST');
  await inputs.first().fill('IMP(S,O)');
  await inputs.first().press('Enter');
  await page.waitForFunction(()=>!document.querySelectorAll('section input')[1].disabled);
  assert.equal(await at('#status').textContent(),'P2 running');
  await inputs.last().press('Enter');
  await idle();
  assert.match(await at('section pre').last().textContent(),/PART RETURNED/);
  assert.match(await at('section pre').first().textContent(),/SAVED/);
  assert.deepEqual(await page.evaluate(async()=> (await indexedDB.databases()).map(d=>d.name)),['icl-781a-installation-1976-1']);
  console.log('Other terminal accepted PARTTEST during compilation');
  await send('LOGOUT');
  const other=await page.context().newPage();
  await other.goto(page.url());
  await other.waitForFunction(()=>document.querySelector('#status').textContent==='P2 idle');
  await inputs.first().fill('GUEST1');
  await inputs.first().press('Enter');
  await page.waitForFunction(()=>/Newer disc/.test(document.querySelector('#status').textContent));
  console.log('Stale tab refused');
}finally{await browser.close()}
