import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const server=createServer((req,res)=>{
 const name=new URL(req.url,'http://localhost').pathname.slice(1);
 if(!/^(781a\/)?[\w-]+\.(html|js|css|bin|tap)$/.test(name)){res.writeHead(404);return res.end()}
 try{
  const body=readFileSync(new URL('../../docs/'+name,import.meta.url));
  res.setHeader('Content-Type',name.endsWith('.bin')?'application/octet-stream':name.endsWith('.js')?'text/javascript':name.endsWith('.css')?'text/css':'text/html');
  res.end(body);
 }catch{res.writeHead(404);res.end()}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try{
 browser=await chromium.launch({channel:'chrome',headless:true});
 const context=await browser.newContext();
 const page=await context.newPage();
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.setDefaultTimeout(360000);
 await page.goto('http://127.0.0.1:'+server.address().port+'/boot55.html');
 const wait=async()=>page.waitForFunction(()=>!document.querySelector('#reboot').disabled);
 await wait();
 assert.equal(await page.locator('#stations button').count(),55);
 await page.locator('#stations button').last().click();
 async function type(line){
  await page.fill('#line',line);
  await page.click('#send');
  await wait();
 }
 for(const line of ['USER55','DEMO','EDIT(S)','%BEGIN','WRITE(55,1)','%ENDOFPROGRAM','.','IMP(S,O)','RUN(O)'])await type(line);
 const check=async()=>{
  const output=await page.textContent('#screen');
  assert.doesNotMatch(output,/DEMO/);
  assert.match(output,/ 55\nCOMMAND:$/);
 };
 await check();
 if(process.argv.includes('--cuts')){
  const {cuts}=await import('./browser-cuts.mjs');
  await cuts(page,wait,type,check);
 }else{
 await page.click('#reboot');await wait();
 for(const line of ['USER55','DEMO','RUN(O)'])await type(line);
 await check();
 await page.click('details:first-of-type summary');
 await page.click('#dump');await wait();
 await page.click('#restore');await wait();
 for(const line of ['USER55','DEMO','RUN(O)'])await type(line);
 await check();
 await page.locator('#stations button').first().click();
 for(const line of ['USER01','DEMO','SYSGEN','SYSGEN','SYSGEN','SYSGEN','SYSGEN'])await type(line);
 assert.match(await page.textContent('#screen'),/PACK READY/);
 await page.click('#spare');await wait();
 await page.locator('#stations button').last().click();
 for(const line of ['USER55','DEMO','RUN(O)'])await type(line);
 await check();
 await type('CHERISH(S)');
 await page.fill('#line','IMP(S,O)');await page.click('#send');
 await page.click('#weekly');
 await page.locator('#stations button').first().click();
 await type('USER01');
 assert.match(await page.textContent('#screen'),/PASSWORD:$/);
 await page.click('#daily');await wait();
 await page.click('#replay');await wait();
 await page.locator('#stations button').last().click();
 for(const line of ['USER55','DEMO','LIST(S)'])await type(line);
 assert.match(await page.textContent('#screen'),/WRITE\(55,1\)\n%ENDOFPROGRAM\nCOMMAND:$/);
 await type('RUN(O)');
 assert.match(await page.textContent('#screen'),/NOT FOUND OR WRONG TYPE\nCOMMAND:$/);
 for(const line of ['EDIT(T)','%BEGIN','PRINTSTRING("EDINBURGH")','%ENDOFPROGRAM','.','IMP(T,TO)','RUN(TO)'])await type(line);
 assert.match(await page.textContent('#screen'),/EDINBURGH\nCOMMAND:$/);
 }
 for(const width of [390,1280]){
  await page.setViewportSize({width,height:870});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }
 assert.deepEqual(errors,[]);
 console.log('Station 55 compiled, ran and reloaded after IPL');
}finally{await browser?.close();server.close()}
