import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 const context=await browser.newContext();
 const url='http://127.0.0.1:8719/781a-ipl.html?day&six=1976';
 const open=async()=>{
   const page=await context.newPage();
   await page.goto(url);
   await idle(page);
   return page;
 };
 const idle=page=>page.waitForFunction(()=>document.querySelector('#status').textContent==='P2 idle');
 const send=async(page,...values)=>{
   for(const line of values){
    await page.locator('section input').first().fill(line);
    await page.locator('#both').click();
    await idle(page);
   }
 };
 const a=await open();
 await send(a,'GUEST1','DEMO','EDIT(S)','%BEGIN','WRITE(39,1)','%ENDOFPROGRAM','.','EDIT(J)','IMP(S,O)','RUN(O)','.','DETACH(J)','STOP');
 const q=p=>p.locator('#queue').textContent();
 assert.match(await q(a),/Standard/);
 await a.locator('[data-unit=night]').click();
 await a.waitForFunction(()=>document.querySelector('#status').textContent==='P2 running');
 await a.close();
 const b=await open();
 assert.match(await q(b),/Standard/);
 // This second mount has advanced the durable revision.
 const c=await open();
 await b.bringToFront();
 await b.locator('[data-unit=night]').click();
 await b.waitForFunction(()=>document.querySelector('#status').textContent!=='P2 running');
 assert.match(await b.locator('#status').textContent(),/Newer disc/);
 assert.match(await q(c),/Standard/);
 await c.bringToFront();
 await c.locator('[data-unit=night]').click();
 await idle(c);
 assert.match(await q(c),/Output RC 0/);
 const d=await open();
 await send(d,'GUEST1','DEMO','RUN(O)');
 assert.match(await d.locator('section pre').first().textContent(),/ 39\nCOMMAND:/);
 console.log('Tab loss, stale transaction and committed object after reload verified');
}finally{await browser.close()}
