import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const server=createServer((req,res)=>{
 const name=new URL(req.url,'http://localhost').pathname.slice(1);
 if(!/^(781a\/)?[\w-]+\.(html|js|css|bin)$/.test(name)){res.writeHead(404);return res.end()}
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
 const page=await browser.newPage();
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.setDefaultTimeout(360000);
 await page.goto('http://127.0.0.1:'+server.address().port+'/scale.html');
 const wait=async()=>page.waitForFunction(()=>{
  const p=document.querySelector('#phase').textContent;
  if(p.includes('Reset to restart'))throw Error(p);
  return /^(Ready|Waiting for input|Verified)/.test(p);
 });
 await wait();
 for(const count of process.argv.slice(2).map(Number).concat(6)){
  await page.selectOption('#size',String(count));await wait();
  assert.equal(await page.locator('#stations button').count(),count);
  await page.click('#login');await wait();
  assert.equal(await page.textContent('#locked'),String(Math.ceil(count/14)));
  await page.locator('#stations button').last().click();
  await page.fill('#line','FLIST');await page.click('#send');await wait();
  assert.match(await page.textContent('#screen'),/S COMMAND:/);
  await page.click('#compile');await wait();
  assert.equal(await page.textContent('#phase'),'Verified '+count+' results');
  for(let i=0;i<count;i++){
   await page.locator('#stations button').nth(i).click();
   const text=await page.textContent('#screen');
   assert.doesNotMatch(text,/DEMO/);
   assert.equal(Number(text.split('Compilation ended').pop()),i+1);
  }
  assert.equal(await page.textContent('#locked'),'0');
  assert.equal(await page.textContent('#frames'),'0 / 201');
  console.log(count,'results verified, all frames released');
 }
 for(const width of [390,1280]){
  await page.setViewportSize({width,height:870});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }
 await page.click('#reset');await wait();
 assert.deepEqual(errors,[]);
 console.log('Reset, password suppression and both widths verified');
}finally{await browser?.close();server.close()}
