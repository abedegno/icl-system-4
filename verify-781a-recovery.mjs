import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
  const context=await browser.newContext();
  let page=await context.newPage();
  const url=process.argv[2]||'http://127.0.0.1:8719/781a-ipl.html';
  const at=s=>page.locator(s);
  const wait=async text=>page.waitForFunction(t=>document.querySelector('#status').textContent===t,text,{timeout:90000});
  async function pair(a,b=a){
    await at('section input').nth(0).fill(a);
    await at('section input').nth(1).fill(b);
    await at('#both').click();
    await wait('P2 idle');
  }
  async function check(){
    await pair('GUEST1','GUEST2');
    await pair('DEMO');
    await pair('RUN(O)');
    assert.match(await at('section pre').first().textContent(),/ 42\nCOMMAND:$/);
    assert.match(await at('section pre').last().textContent(),/ 55\nCOMMAND:$/);
  }
  await page.goto(url);
  await wait('P2 idle');
  for(const line of ['GUEST1','DEMO','EDIT(S)','%BEGIN','WRITE(42,1)','%ENDOFPROGRAM','.','IMP(S,O)'])
    await pair(line,line.replace('GUEST1','GUEST2').replace('42','55'));
  await at('#control summary').click();
  const rescue=page.waitForEvent('download');
  await at('[data-op=RESCUE]').click();
  const boot=await (await rescue).path();
  const download=page.waitForEvent('download');
  await at('[data-op=DUMP]').click();
  const file=await (await download).path();
  const blocks=[];
  await context.route('**/recovery.tap*',route=>{blocks.push(route.request().url());return route.abort();});
  await context.route('**/system.bin*',route=>{blocks.push(route.request().url());return route.abort();});
  const tab=context.waitForEvent('page');
  await at('#blank').click();
  page=await tab;
  await wait('Mount dump tape');
  await at('#bootReel').setInputFiles(boot);
  await at('#dumpReel').setInputFiles(file);
  await at('#mount button').click();
  await wait('P2 idle');
  console.log(await at('#typewriter').textContent());
  assert.match(await at('#typewriter').textContent(),/MAGIPLS/);
  await check();
  await pair('LOGOUT');
  await page.reload();
  await wait('P2 idle');
  await check();
  assert.deepEqual(blocks,[]);
  console.log('Two saved programs survived recovery and reload without system.bin');
}finally{await browser.close();}
