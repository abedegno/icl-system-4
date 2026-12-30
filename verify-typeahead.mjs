// Optional offline browser test. Pass the path to playwright-core/index.mjs
// if Playwright is installed outside this project.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const {chromium}=await import(process.argv[2] ?
  pathToFileURL(resolve(process.argv[2])).href : 'playwright-core');
const browser=await chromium.launch({channel:'chrome'});
try {
  const page=await browser.newPage({offline:true});
  const log=()=>page.locator('#history').textContent();
  const send=async text=>{
    await page.fill('#line',text);
    await page.press('#line','Enter');
  };
  const wait=async suffix=>{
    await page.waitForFunction(s=>document.querySelector('#history').textContent.endsWith(s)
      || document.querySelector('#state').textContent.includes('unchanged'),suffix);
    assert.ok((await log()).endsWith(suffix),await page.locator('#state').textContent());
  };
  const paste=async text=>page.evaluate(s=>{
    const clipboardData=new DataTransfer();
    clipboardData.setData('text/plain',s);
    document.querySelector('#line').dispatchEvent(new ClipboardEvent('paste',{clipboardData}));
  },text);
  await page.goto(new URL('./docs/toal-disc.html',import.meta.url).href);
  await page.click('#boot');
  await wait('COMMAND:');
  await send('echo(Mixed)');
  await wait('COMMAND:');
  assert.ok((await log()).includes('[MIXED]'));
  await page.press('#line','Control+a');
  await wait('SET:');
  await send('L');
  await send('ECHO(Mixed)');
  await wait('COMMAND:');
  assert.ok((await log()).includes('[Mixed]'));
  await page.press('#line','Control+a');
  await send('U');
  await page.fill('#line','ECHO(DEIL');
  await page.press('#line','Backspace');
  await page.press('#line','Backspace');
  await page.keyboard.type('LIVER)');
  await page.press('#line','Enter');
  await wait('COMMAND:');
  assert.ok((await log()).includes('ECHO(DEIL\\LI\\LIVER)\n[DELIVER]'));
  await page.fill('#line','WRONG');
  await page.press('#line','Escape');
  await wait('INT:');
  await page.press('#line','Enter');
  await wait('COMMAND:');
  await send('ECHO(');
  await wait('Param:');
  await send('TEST)');
  await wait('COMMAND:');
  assert.match(await log(),/Param:TEST\)\n\[TEST\]\n\r\nCOMMAND:$/);

  // Both lines arrive in one event, before the intermediate read.
  await paste('ECHO(\r\nAHEAD)\r\n');
  await wait('COMMAND:');
  assert.match(await log(),/ECHO\(\nAHEAD\)\n\[AHEAD\]\n\r\nCOMMAND:$/);
  await paste('ECHO(\nPART');
  await page.waitForFunction(()=>document.querySelector('#state').textContent.includes('Connected'));
  assert.ok((await log()).endsWith('ECHO(\n'));
  assert.equal(await page.inputValue('#line'),'PART');
  await send('PARTIAL)');
  await wait('COMMAND:');
  assert.match(await log(),/PARTIAL\)\n\[PARTIAL\]/);

  await paste('IMP(HELLO,OBJ)\nR(OBJ)\n');
  await wait('COMMAND:');
  assert.match(await log(),/IMP\(HELLO,OBJ\)\nR\(OBJ\)\nCompiled OBJ\n 55\n/);
  await page.press('#line','Control+y');
  await wait('COMMAND:');
  await page.press('#line','Tab');
  assert.equal(await page.inputValue('#line'),'      ');
  await page.press('#line','Control+x');
  await send('BUFFER1');
  await wait('INPUT: ');
  for(const key of ['M','T','Q']) {
    await page.press('#line','Escape');
    await send(key);
    await wait(key==='Q'?'COMMAND:':'INPUT: ');
  }
  assert.match(await log(),/MSECS +[0-9]+ PTS +1 USERS/);
  assert.match(await log(),/SIGNAL WT 128 +TERMINATION REQUESTED/);
  // Let the application advance through multiple displays without a line.
  const before=(await log()).length;
  await send('MODEL');
  await page.waitForFunction(()=>document.querySelector('#history').textContent.includes('TIME SINCE START= 1000.000'));
  assert.equal(await page.locator('#state').textContent(),'Running…');
  await page.press('#line','Escape');
  await send('Q');
  await wait('COMMAND:');
  assert.match((await log()).slice(before),/INT:[^]*SIGNAL WT 128 +TERMINATION REQUESTED/);
  await paste('QUIT\nECHO(STALE)\n');
  await page.waitForSelector('#save:enabled');
  await page.click('#boot');
  await wait('COMMAND:');
  await send('R(OBJ)');
  await wait('COMMAND:');
  assert.match(await log(),/COMMAND:R\(OBJ\)\n 55\n \n\r\nCOMMAND:$/);
  assert.doesNotMatch(await log(),/\[STALE\]/);
  // Commit a disc during an active login. Reload without sending QUIT.
  await send('E(HELLO/SAVED)');
  await wait('>');
  await send('%C');
  await wait('COMMAND:');
  await page.press('#line','Escape');
  await send('M');
  await wait('COMMAND:');
  await page.waitForFunction(()=>document.querySelector('#checkpoint').textContent.includes('saved in this browser'));
  await page.reload();
  await page.click('#recover:enabled');
  await page.click('#boot');
  await wait('COMMAND:');
  await send('LIST(SAVED)');
  await wait('COMMAND:');
  assert.match(await log(),/%CYCLE I=1,1,10/);
  console.log('Offline terminal, ECCE, type-ahead and INT M recovery passed.');
} finally {
  await browser.close();
}
