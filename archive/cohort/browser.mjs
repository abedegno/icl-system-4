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
 page.setDefaultTimeout(180000);
 await page.goto('http://127.0.0.1:'+server.address().port+'/cohort.html');
 const wait=async()=>page.waitForFunction(()=>!document.querySelector('#boot').disabled);
 const action=async id=>{await page.click('#'+id);await wait();console.log(id,await page.textContent('#status'))};
 const screens=page.locator('#stations pre');
 await wait();
 assert.equal(await screens.count(),6);
 assert.ok((await screens.allTextContents()).every(s=>s.includes('SYSTEM NAME:')));
 await action('login');
 assert.ok((await screens.allTextContents()).every(s=>!s.includes('DEMO')));
 await action('demo');
 assert.equal(await page.textContent('#status'),'Six results verified');
 assert.ok(Number(await page.textContent('#refs'))>=2);
 for(const [i,text] of (await screens.allTextContents()).entries())assert.ok(text.endsWith(' '+(41+i)+'\nCOMMAND:'));
 await action('boot');await action('login');
 for(let i=0;i<6;i++)await page.locator('input').nth(i).fill('RUN(O)');
 await action('send');
 for(const [i,text] of (await screens.allTextContents()).entries())assert.ok(text.endsWith(' '+(41+i)+'\nCOMMAND:'));
 const input=page.locator('input').last();
 await input.fill('FLIST');await input.press('Enter');await wait();
 assert.match(await screens.last().textContent(),/O\nS\nCOMMAND:/);
 assert.doesNotMatch(await screens.first().textContent(),/FLIST/);
 for(const width of [390,1280]){
  await page.setViewportSize({width,height:850});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }
 await action('reset');
 await input.fill('GUEST2');await input.press('Enter');await wait();
 assert.equal(await input.getAttribute('type'),'password');
 await input.fill('WRONG');await input.press('Enter');await wait();
 assert.doesNotMatch(await screens.last().textContent(),/WRONG/);
 assert.equal(await input.getAttribute('type'),'text');
 assert.deepEqual(errors,[]);
 console.log('Six replies, restart, station 6 in isolation, widths and reset verified');
}finally{await browser?.close();server.close()}
