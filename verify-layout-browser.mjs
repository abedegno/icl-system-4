// Optional smoke test. Requires playwright-core and a local Chrome installation.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright-core');
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
  const p=await browser.newPage();
  p.setDefaultTimeout(200000);
  p.on('dialog',d=>d.accept());
  p.on('pageerror',e=>console.log(e.message));
  p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,180));});
  if(!process.argv[2])await p.route('http://localhost/**',route=>{
    const path=new URL(route.request().url()).pathname;
    if(!/^\/[\w.-]+\.(js|json|html)$/.test(path))return route.abort();
    return route.fulfill({path:'docs'+path});
  });
  await p.goto(process.argv[2]||'http://localhost/layout.html');
  const at=s=>p.locator(s);
  async function ready(){
    await p.waitForFunction(()=>/Ready|Stopped/.test(document.querySelector('#state').textContent));
    const text=await at('#log').textContent();
    console.log(text.slice(-120));
    assert.equal(await at('#state').textContent(),'Ready');
  }
  await ready();
  for(const [id,name,n] of [['edit','DOC',1],['manual','MANUAL',7],['guide','GUIDE',84]]){
    await at('#'+id).click();
    await ready();
    assert.equal(await at('#files').inputValue(),name);
    assert.equal(await at('#page').innerText(),'Page 1 of '+n);
    if(n===1)assert.match(await at('#window').textContent(),/hello world/);
    if(n===7)assert.match(await at('#window').textContent(),/DOCUMENT PRODUCTION PROGRAM/);
  }
  const download=async id=>{
    const event=p.waitForEvent('download');
    await at('#'+id).click();
    return (await event).path();
  };
  const data=readFileSync(await download('raw'));
  assert.equal(createHash('sha256').update(data).digest('hex'),'9d5ceb6ffaa25045b0ee0d164ca6a2d64a7fdc1fc5134df4b71138389303ec0b');
  await p.evaluate(()=>{window.print=()=>{};});
  await at('#print').click();
  assert.equal(await at('#all .sheet').count(),84);
  const pdf=await p.pdf({preferCSSPageSize:true});
  assert.equal((pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length,84);
  const saved=await download('save');
  await p.setViewportSize({width:390,height:844});
  await at('#disc').setInputFiles(saved);
  await p.waitForFunction(()=>document.querySelector('#log').textContent.indexOf('GUIDE saved')<0);
  await ready();
  await at('#files').selectOption('GUIDE');
  await at('#next').click();
  assert.equal(await at('#page').innerText(),'Page 2 of 84');
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await at('#line').fill('LIST COPY');
  await at('#line').press('Enter');
  await ready();
  assert.match(await at('#log').textContent(),/HELLO WORLD/);
  console.log('ECCE, both manuals, PDF, catalogue reload and mobile layout passed');
}finally{await browser.close();}
