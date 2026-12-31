// Optional integration check. Set NODE_PATH to a playwright-core installation.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
  const page=await browser.newPage({viewport:{width:1250,height:890}});
  page.setDefaultTimeout(30000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,300));});
  await page.goto(process.argv[2]||'http://127.0.0.1:8719/781a.html');
  const at=s=>page.locator(s),input=i=>at('input').nth(i);
  const paper=i=>at('section pre').nth(i).textContent();
  async function idle(){
    await page.waitForFunction(()=>document.querySelector('#status').textContent==='P2 idle');
  }
  await idle();
  assert.equal(await at('#trace span').count(),60);
  await input(0).fill('123');
  await input(1).fill('ABC');
  await at('#both').click();
  await idle();
  assert.match(await paper(0),/ 6\n$/);
  assert.match(await paper(1),/ 65 66 67\n$/);
  if(process.argv[3])await page.screenshot({path:process.argv[3]});
  await at('#idle').click();
  await idle();
  await at('section summary').nth(1).click();
  const edit=at('textarea').nth(1);
  await edit.fill('%begin\n%integer c\nreadsymbol(c)\nwrite(c+1,1)\n%endofprogram');
  await at('.compile').nth(1).click();
  await idle();
  await input(1).fill('A');
  await input(1).press('Enter');
  await idle();
  assert.match(await paper(1),/ 66$/);
  assert.ok(await input(1).isDisabled());
  await input(0).fill('4');
  await input(0).press('Enter');
  await idle();
  assert.match(await paper(0),/ 10\n$/);
  await page.setViewportSize({width:375,height:800});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(errors,[]);
  console.log('Two terminals, checkpoint, independent replacement, mobile width passed');
}finally{await browser.close();}
