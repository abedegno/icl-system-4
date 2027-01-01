// Run against a local docs server. No existing browser profile is used.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
  const context=await browser.newContext({viewport:{width:1250,height:900}});
  const page=await context.newPage();
  const full=process.env.SYSGEN==="full";
  const generate=full||process.env.SYSGEN==="1";
  page.setDefaultTimeout(600000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const at=s=>page.locator(s);
  const paper=i=>at('section pre').nth(i).textContent();
  async function idle(){
    await page.waitForFunction(()=>!['Loading RDU…','P2 running'].includes(document.querySelector('#status').textContent));
    assert.equal(await at('#status').textContent(),'P2 idle');
  }
  async function pair(a,b=a){
    if(a===undefined)await at('#step').click();
    else{
      await at('input').nth(0).fill(a);
      await at('input').nth(1).fill(b);
    }
    await at('#both').click();
    await idle();
  }
  await page.goto(process.argv[2]||'http://127.0.0.1:8719/781a-ipl.html');
  await idle();
  assert.match(await at('#ipl').textContent(),/Installed system media/);
  for(let i=0;i<9;i++)await pair();
  assert.match(await paper(0),/ 42\nCOMMAND:$/);
  assert.match(await paper(1),/ 55\nCOMMAND:$/);
  assert.doesNotMatch(await paper(0),/DEMO/);
  assert.match(await at('#proof').textContent(),/Shared BASEFILE/);
  console.log(await at('#proof').textContent());
  if(generate){
    await at('#control summary').click();
    assert.equal(await at('[data-op=CHANGE]').isDisabled(),true);
    assert.match(await at('#unit').textContent(),/RDU A/);
    await at(full?'[data-op=REBUILD]':'[data-op=BUILD]').click();
    await idle();
    const parts=['SUPERVISOR','DIRECTOR','DEMONS','BASEFILE'];
    parts.unshift(...(full?['IMP 9/18','RUNTIME','PERMRTS']:['RUNTIME']));
    for(const part of parts){
      await at('input').first().fill('SYSGEN');
      await at('form button').first().click();
      if(part==='IMP 9/18'){
        await page.waitForFunction(()=>document.querySelector('#meter').textContent.includes('instructions'));
        await at('#notice input').fill('MESSAGE FROM OPERATOR');
        await at('#notice button').click();
      }
      await idle();
      if(part==='IMP 9/18')assert.match(await paper(0),/MESSAGE FROM OPERATOR/);
      assert.ok((await paper(0)).includes(part+'\nVERIFIED'),(await paper(0)).slice(-250));
      assert.equal(await at('[data-op=CHANGE]').isDisabled(),part!=='BASEFILE');
      console.log(part,'verified by guest');
    }
  }
  await pair('LOGOUT');
  await at(generate?'[data-op=CHANGE]':'#shutdown').click();
  await page.waitForFunction(()=>document.querySelector('#status').textContent.startsWith('Power off'));
  await page.context().route('**/system.bin*',route=>route.abort());
  await Promise.all([page.waitForEvent('load'),at('#reset').click()]);
  await idle();
  assert.match(await at('#ipl').textContent(),/Mounted saved media/);
  console.log(await at('#ipl').textContent());
  assert.match(await at('#unit').textContent(),generate?/RDU B/:/RDU A/);
  // An older worker must never overwrite the newer mount.
  const other=await page.context().newPage();
  await other.goto(page.url());
  await other.waitForFunction(()=>document.querySelector('#status').textContent==='P2 idle');
  await at('input').first().fill('GUEST1');
  await at('form button').first().click();
  await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('Newer disc'));
  await other.close();
  await page.reload();
  await idle();
  await pair('GUEST1','GUEST2');
  await pair('DEMO');
  await pair('RUN(O)');
  assert.match(await paper(0),/ 42\nCOMMAND:$/);
  assert.match(await paper(1),/ 55\nCOMMAND:$/);
  await page.setViewportSize({width:375,height:800});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(errors,[]);
  console.log('IPL, guest logins, compile, power off, remount without download and both RUNs passed.');
}finally{await browser.close();}
