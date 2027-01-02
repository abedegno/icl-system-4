import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const read=file=>readFileSync(new URL(file,import.meta.url),'utf8');
const server=createServer((req,res)=>{
 const name=new URL(req.url,'http://localhost').pathname.slice(1);
 if(!/^(781a\/)?[\w-]+\.(html|js|css)$/.test(name)){res.writeHead(404);return res.end()}
 try{
  const body=read('../../docs/'+name);
  res.setHeader('Content-Type',name.endsWith('.js')?'text/javascript':name.endsWith('.css')?'text/css':'text/html');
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
 await page.goto('http://127.0.0.1:'+server.address().port+'/admission.html');
 const run=async value=>{await page.selectOption('#mode',value);await page.click('form button:first-of-type')};
 await run('55');await page.click('#stop');
 assert.equal(await page.textContent('#status'),'Stopped');
 for(const mode of ['2','5c','25','30','45','55','136','25c']){
  await run(mode);
  await page.waitForFunction(()=>document.querySelector('#stop').disabled,null,{timeout:160000});
  assert.equal(await page.textContent('#status'),'Verified');
  const results=(await page.textContent('#answers')).trim().split('\n').map(s=>s.trim().split(/\s+/).slice(1).join(' '));
  const log=await page.textContent('#log');
  if(mode.endsWith('c')){
   const r=JSON.parse(read('results/'+(mode==='5c'?'native':'25')+'.json'));
   assert.deepEqual(results.map(Number),r.results);
   assert.ok(log.includes(r.compile.dispatches+' dispatches'));
  }else if(mode==='136'){
   assert.deepEqual(results,read('results/replay.jsonl').trim().split('\n').slice(1).flatMap(line=>JSON.parse(line).outputs));
  }else assert.deepEqual(results,Array.from({length:+mode},(_,i)=>'1 '+(33+i)));
  for(const width of [390,1280]){
   await page.setViewportSize({width,height:850});
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
  console.log(mode,results.length,'verified',await page.locator('meter').count(),'stages');
 }
 assert.deepEqual(errors,[]);
}finally{await browser?.close();server.close()}
