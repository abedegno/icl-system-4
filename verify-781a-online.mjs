import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
  const page=await browser.newPage();
  page.setDefaultTimeout(90000);
  const at=s=>page.locator(s);
  const idle=async()=>{
    await page.waitForFunction(()=>!['Loading RDU…','P2 running','Reading backup tapes…'].includes(document.querySelector('#status').textContent));
    assert.equal(await at('#status').textContent(),'P2 idle');
  };
  async function send(a,b=a.replace('42','55'),backup){
    await at('section input').first().fill(a);
    await at('section input').last().fill(b);
    if(backup){
      await at('#withUsers').check();
      await at('[data-op='+backup+']').click();
    }else await at('#both').click();
    await idle();
  }
  page.on('pageerror',e=>console.error(e.message));
  await page.goto(process.argv[2]||'http://127.0.0.1:8719/781a-ipl.html?operator');
  await idle();
  await at('#control summary').click();
  await send('GUEST1','GUEST2');
  for(const s of ['DEMO','EDIT(S)','%BEGIN','WRITE(42,1)','%ENDOFPROGRAM','.','CHERISH(S)'])await send(s);
  for(const input of await at('section input').all())await input.fill('IMP(S,O)');
  await at('#both').click();
  await page.waitForFunction(()=>document.querySelector('#status').textContent==='P2 running'&&
    !document.querySelector('[data-op=WEEKLY]').disabled);
  await at('[data-op=WEEKLY]').click();
  await idle();
  assert.match(await at('#typewriter').textContent(),/WEEKLY queued for P2/);
  assert.equal(await at('#reels a').count(),2);
  console.log(await at('#backupReport').textContent());
  for(const s of ['EDIT(S)','%BEGIN','WRITE(77,1)','%ENDOFPROGRAM','.'])await send(s,'FLIST');
  await send('RUN(O)','RUN(O)','DAILY');
  assert.match(await at('section pre').first().textContent(),/ 42\nCOMMAND:$/);
  assert.match(await at('section pre').last().textContent(),/ 55\nCOMMAND:$/);
  console.log(await at('#backupReport').textContent());
  await page.reload();
  await idle();
  if(!await at('#reels').isVisible())await at('#control summary').click();
  assert.equal(await at('#reels a').count(),4);
  const reels=[];
  for(const a of await at('#reels a').all()){
    const next=page.waitForEvent('download');
    await a.click();
    const file=await next;
    console.log(file.suggestedFilename());
    reels.push({name:file.suggestedFilename(),mimeType:"application/octet-stream",buffer:readFileSync(await file.path())});
  }
  await send("GUEST1","GUEST2");
  await send("DEMO");
  await send('ARCHIVE(S)');
  await at('[data-op=MIGRATE]').click();
  await idle();
  assert.equal(await at('#reels a').count(),8);
  await page.reload();
  await idle();
  if(!await at('#reels').isVisible())await at('#control summary').click();
  const shelf=[];
  for(const a of await at('#reels a').all()){
    if(!(await a.getAttribute('download')).includes('-B-1-ARCHIVE'))continue;
    const download=page.waitForEvent('download');
    await a.click();
    const f=await download;
    shelf.push({name:f.suggestedFilename(),mimeType:'application/octet-stream',buffer:readFileSync(await f.path())});
  }
  assert.equal(shelf.length,2);
  const nextDump=page.waitForEvent('download');
  await at('[data-op=DUMP]').click();
  const system=readFileSync(await (await nextDump).path());
  await page.goto(new URL('?recover',page.url()).href);
  await at('#dumpReel').setInputFiles({name:'system.tap',mimeType:'application/octet-stream',buffer:system});
  await at('#mount button').click();
  await page.waitForFunction(()=>document.querySelector('#status').textContent==='P2 idle');
  await at('#control summary').click();
  await at('#shelf input').setInputFiles(shelf);
  await at('#shelf button').click();
  await idle();
  assert.match(await at('#typewriter').textContent(),/ARCHIVE TAPES MOUNTED/);

  await send('GUEST1','GUEST2');
  await send('DEMO');
  await send('FINDFILE(S)');
  for(const t of await at('section pre').all())assert.match(await t.textContent(),/S 01\/03\/74 1\nCONTINUE SEEK\?$/);
  await send('N');
  await send('FINDFILE(,.LP)');
  assert.match(await at('#paper').textContent(),/GUEST1.S 01\/03\/74 1\n/);
  await send('RESTORE(S)');
  for(let i=0;i<2;i++){
    const q=(await at('#request').textContent()).includes('MANAGR')?'MANAGR':'ENGINR';
    await at('#reel').selectOption({label:q+'-B · 1'});
    await at('#loadReel').click();
    await idle();
  }
  for(const t of await at('section pre').all())assert.match(await t.textContent(),/S RESTORED/);
  console.log('Both terminals retrieved S from the second archive copies after IPL');
  await page.goto(new URL('?recover&files',page.url()).href);
  await at('#fileReels').setInputFiles(reels);
  await at('#fileRecovery button').click();
  await idle();
  await send('GUEST1','GUEST2');
  for(const s of ['DEMO','IMP(S,O)','RUN(O)'])await send(s);
  assert.match(await at('section pre').first().textContent(),/ 77\nCOMMAND:$/);
  assert.match(await at('section pre').last().textContent(),/ 55\nCOMMAND:$/);
  await at('#control summary').click();
  await send('ARCHIVE(S)','FLIST');
  await at('[data-op=MIGRATE]').click();
  await idle();
  await send('RESTORE(S)','FLIST');
  await at('#deck').waitFor({state:'visible'});
  await send('FLIST','FLIST');
  await at('section input').first().fill('FLIST');
  await at('section input').last().fill('IMP(S,O)');
  await at('#both').click();
  await page.waitForFunction(()=>document.querySelector('#status').textContent==='P2 running'&&document.querySelector('[data-op=WEEKLY]').disabled===false);
  await at('#loadReel').click();
  await idle();
  assert.match(await at('section pre').first().textContent(),/S RESTORED/);
  await send('LIST(S)','RUN(O)');
  assert.match(await at('section pre').first().textContent(),/WRITE\(77,1\)/);
  assert.match(await at('section pre').last().textContent(),/ 55\nCOMMAND:$/);
  console.log(await at('#channel').textContent());
  console.log('Guest recovered 77 and 55 from four browser tapes');
}finally{await browser.close();}
