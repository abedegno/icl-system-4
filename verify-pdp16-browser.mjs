// Optional smoke test. Requires playwright-core and a local Chrome installation.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const browser=await chromium.launch({channel:'chrome',headless:true});
try {
  const page=await browser.newPage();
  page.setDefaultTimeout(120000);
  page.on('dialog',d=>d.accept());
  page.on('pageerror',e=>console.error(e.message));
  await page.goto(process.argv[2]||new URL('docs/pdp16.html',import.meta.url).href);
  const at=s=>page.locator(s);
  const paper=()=>at('pre').textContent();
  async function waitFor(selector){
    await page.waitForFunction(s=>document.querySelector(s)||/stopped|paused/i.test(document.querySelector('#state').textContent),selector);
    console.log(await at('#state').textContent(),(await paper()).slice(-180));
    assert.doesNotMatch(await at('#state').textContent(),/stopped|paused/i);
  }
  for(const flag of ['0','1']){
    await waitFor('#run:enabled');
    await at('#branch').selectOption(flag);
    await at('#run').click();
    await waitFor('#save:enabled');
    const log=await paper();
    assert.match(log,/24 STATEMENTS COMPILED/);
    assert.match(log,flag==='0'?/GPI= +A\s+BREAKPOINT LINE 2A/:/GPI= +3F\s+BREAKPOINT LINE 2A/);
    for(const [id,rx] of [['WIRE',/37 +5CK1 <=> ACL1/],['CHART',/END OF FLO/],['DUMP',/OBJECT41525448/]]){
      await at('#view').selectOption(id);
      assert.match(await paper(),rx);
    }
    if(flag==='0')await at('#reset').click();
  }
  const download=page.waitForEvent('download');
  await at('#save').click();
  await page.setViewportSize({width:390,height:844});
  await at('#file').setInputFiles(await (await download).path());
  await waitFor('#line:enabled');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  for(const command of ['LIST(WIRE)','QUIT']){
    await at('#line').fill(command);
    await at('#line').press('Enter');
    await waitFor(command==='QUIT'?'#save:enabled':'#line:enabled');
  }
  assert.match(await paper(),/37 +5CK1 <=> ACL1/);
  await at('#view').selectOption('CHART');
  assert.match(await paper(),/END OF FLO/);
}finally{await browser.close();}
