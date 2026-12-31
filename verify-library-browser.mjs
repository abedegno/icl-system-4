// Optional smoke test. Requires playwright-core and a local Chrome installation.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const browser=await chromium.launch({channel:'chrome',headless:true});
try {
  const page=await browser.newPage({viewport:{width:1250,height:830}});
  page.setDefaultTimeout(90000);
  page.on('dialog',d=>d.accept());
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(process.argv[2] || new URL('docs/libraries.html',import.meta.url).href);
  const at=s=>page.locator(s);
  const paper=i=>at('pre').nth(i).innerText();
  async function idle() {
    await page.waitForFunction(()=>document.querySelector('#state').textContent.includes('stopped')
      || [...document.querySelectorAll('form input')].every(i=>!i.disabled));
    assert.doesNotMatch(await at('#state').innerText(),/stopped/);
  }
  async function pair(a,b) {
    await at('#line0').fill(a);
    await at('#line1').fill(b);
    await at('#both').click();
    await idle();
  }
  async function send(i,line) {
    await at('#line'+i).fill(line);
    await at('#line'+i).press('Enter');
  }
  await idle();
  if(await at('#frame-example').count()){
    if(await at('#director-frames').count()){
      await pair('USERLIB(LOCAL)','USERLIB(LOCAL)');
      await pair('PERMITLIB(LOCAL,GUEST2,RS)','PERMITLIB(LOCAL,GUEST1,RS)');
      const sample=await at('#director-frames').textContent();
      console.log(sample);
      assert.match(sample,/Shared Director X'/);
      assert.match(sample,/Master pages X'34000' and X'35000'/);
      assert.equal(new Set(sample.match(/X'[A-F0-9]+'/g)).size,5);
      for(const i of [0,1])assert.doesNotMatch(await paper(i),/Permission failed/);
      await page.reload();
      await idle();
    }
    await pair('#LISTSFI','#LISTSFI');
    for(const i of [0,1])assert.match(await paper(i),/LASTBASE/);
    await pair('IMP(HELLO,ONE)','IMP(HELLO,TWO)');
    await pair('R(ONE)','R(TWO)');
    for(const i of [0,1])assert.match(await paper(i),/ 55/);
    for(const line of (await at('#frame-example').textContent()).split('\n')){
      await send(0,line);
      await idle();
      if(line==='$UP'){
        await send(1,'R(TWO)');
        await idle();
        assert.equal((await paper(1)).match(/ 55/g).length,2);
      }
    }
    assert.match(await paper(0),/INNER[\s\S]*OUTER[\s\S]*RED 88/);
    console.log('Two-segment selection, parallel HELLO and IMPMON passed.');
    await page.reload();
    await idle();
  }
  await at('#example').click();
  await idle();
  const monitor=await at('#monitor').innerText();
  console.log(monitor);
  assert.match(monitor,/Virtual pages X'DF0000' and X'DE0000'/);
  const m=monitor.match(/Shared code X'([A-F0-9]+)' · Private data X'([A-F0-9]+)' and X'([A-F0-9]+)'/);
  assert.ok(m && m[2]!==m[3]);
  assert.match(await paper(0),/A 10000/);
  assert.match(await paper(1),/B 10000/);
  await at('select').nth(1).selectOption('L');
  await pair('mytest(Mix)','MYTEST(Mix)');
  assert.match(await paper(0),/MIX 10000/);
  assert.match(await paper(1),/Mix 10000/);
  await pair('IMP(HELLO,ONEOBJ)','IMP(MYLIST,TWOOBJ)');
  assert.match(await paper(0),/Compiled ONEOBJ/);
  assert.match(await paper(1),/Compiled TWOOBJ/);
  await send(0,'QUIT');
  await page.waitForFunction(()=>document.querySelector('#state').innerText==='One user logged in');
  await send(1,'MYTEST(C)');
  await page.waitForFunction(()=>document.querySelectorAll('pre')[1].innerText.includes('C 10000'));
  await send(1,'QUIT');
  const download=page.waitForEvent('download');
  await at('#save').click();
  await at('#file').setInputFiles(await (await download).path());
  await idle();
  await pair('USERLIB(LOCAL)','USERLIB(LOCAL)');
  await pair('MYTEST(D)','MYTEST(E)');
  assert.match(await paper(0),/D 10000/);
  assert.match(await paper(1),/E 10000/);
  const example=await at('#trace-example').textContent();
  for(const line of example.split('\n')){
    await send(0,line);
    await idle();
  }
  assert.match(await paper(0),/ILLEGAL CALL ON ROUTINE NOWHERE[\s\S]*ANSWER = 42[\s\S]*TOTAL = 35/);
  assert.doesNotMatch(await paper(1),/MONITOR ENTERED/);
  for(const line of (await at('#divide-example').textContent()).split('\n')){
    await send(1,line);
    await idle();
  }
  assert.match(await paper(1),/DIVIDE ERROR[\s\S]*X = 42[\s\S]*D = 0[\s\S]*N = 0/);
  assert.doesNotMatch(await paper(0),/DIVIDE ERROR/);
  for(const line of (await at('#opcode-example').textContent()).split('\n')){
    await send(0,line);
    await idle();
  }
  assert.match(await paper(0),/ILLEGAL OPCODE\s+ENTERED FROM LINE 3 OF BLOCK[\s\S]*N = 37/);
  assert.doesNotMatch(await paper(1),/ILLEGAL OPCODE/);
  await pair('MYTEST(F)','MYTEST(G)');
  assert.match(await paper(0),/F 10000/);
  assert.match(await paper(1),/G 10000/);
  console.log('The page example traced both levels and returned to the same terminal.');
  for(const line of (await at('#watch-example').textContent()).split('\n')){
    await send(0,line);
    await idle();
    if(line==='MON_X=42'){
      await send(1,'MYTEST(H)');
      await idle();
      assert.match(await paper(1),/H 10000/);
    }
  }
  assert.match(await paper(0),/MON_X=42[\s\S]*X = 42\s+43/);
  for(const line of (await at('#obey-example').textContent()).split('\n')){
    await send(1,line);
    await idle();
  }
  assert.match(await paper(1),/OBEYFILE\(JOB,RESULTS\)\s+COMMAND: LIST\(RESULTS\)\s+55/);
  console.log('Suspension, independent command and OBEYFILE output passed.');
  await page.setViewportSize({width:375,height:820});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=375));
  assert.deepEqual(errors,[]);
  console.log('Concurrent compilation, independent logout, saved library links and narrow layout passed.');
} finally {
  await browser.close();
}
