// Use a new browser profile so no personal catalogue is changed.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
  const page=await browser.newPage({viewport:{width:1250,height:900}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const at=s=>page.locator(s);
  async function idle(){
    await page.waitForFunction(()=>document.querySelector('#status').textContent==='P2 idle');
  }
  const paper=i=>at('section pre').nth(i).textContent();
  async function pair(a,b){
    if(a===undefined)await at('#step').click();
    else{
      await at('input').nth(0).fill(a);
      await at('input').nth(1).fill(b);
    }
    await at('#both').click();
    await idle();
  }
  await page.goto(process.argv[2]||'http://127.0.0.1:8719/781a-console.html');
  await idle();
  for(let i=0;i<8;i++)await pair();
  assert.match(await paper(0),/ 42\nCOMMAND:$/);
  assert.match(await paper(1),/ 55\nCOMMAND:$/);
  assert.match(await at('#proof').textContent(),/key 3/);
  console.log(await at('#proof').textContent());
  await page.reload();
  await idle();
  await pair('GUEST1','GUEST2');
  await pair('RUN(O)','LIST(S)');
  assert.match(await paper(0),/ 42\nCOMMAND:$/);
  assert.match(await paper(1),/WRITE\(55,1\)/);
  await page.setViewportSize({width:375,height:800});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(errors,[]);
  console.log('Both guest compilers, saved object, saved source and mobile layout passed');
}finally{await browser.close();}
