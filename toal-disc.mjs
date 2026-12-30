import {readFileSync,writeFileSync,renameSync} from 'node:fs';
import {createInterface} from 'node:readline';
import {gzipSync} from 'node:zlib';
import {DiscMachine,Console78} from './archive/toal78/disc.mjs';

const [action,path,user]=process.argv.slice(2);
if(action==='login' && path && user) {
  const raw=readFileSync(path);
  const machine=new DiscMachine(raw);
  const t=await machine.login(user);
  const input=createInterface({input:process.stdin,crlfDelay:Infinity});
  const show=r=>process.stdout.write(r.message+(r.waiting?r.prompt:''));
  const tty=new Console78(machine,t.director,text=>process.stdout.write(text));
  input.on('SIGINT',()=>{
    if(tty.running) tty.interrupt('Q');
    else input.close();
  });
  show(t.first);
  let saved=false;
  try {
    for await(const line of input) {
      const reply=await tty.enter(line);
      show(reply);
      if(reply.waiting) continue;
      machine.close(user);
      if(!raw.equals(readFileSync(path))) throw Error('Pack changed by another session');
      const tmp=path+'.'+process.pid+'.tmp';
      writeFileSync(tmp,machine.image(),{flag:'wx',mode:0o600});
      renameSync(tmp,path);
      saved=true;
      break;
    }
  } finally {
    input.close();
  }
  if(!saved) throw Error('Input ended before logout. Disc unchanged.');
} else if(action==='--browser' || (action==='format' && path)) {
  const read=file=>readFileSync(file,'utf8');
  const seed=JSON.parse(read('docs/toal78.html').split('id="volume">')[1].split('</script>')[0]);
  const {formatDisc}=await import('./archive/toal78/format.mjs');
  const raw=await formatDisc(seed);
  if(action==='format') writeFileSync(path,raw,{flag:'wx',mode:0o600});
  else {
    const {studentImports}=await import('./toal78.mjs');
    const modules=studentImports('disc','archive/toal78/disc.mjs');
    Object.assign(modules.imports,studentImports('tcp78.mjs','archive/toal78/tcp78.mjs').imports);
    modules.imports.worker='data:text/javascript;base64,'+
      readFileSync('archive/toal78/disc-worker.mjs').toString('base64');
    const html=read('archive/toal78/disc.html')
      .replace('<!--imports-->',()=>'<script type="importmap">'+JSON.stringify(modules)+'</script>')
      .replace('PACK_DATA',gzipSync(raw).toString('base64'));
    writeFileSync('docs/toal-disc.html',html);
  }
} else throw Error('Use format FILE, login FILE GUEST1, login FILE GUEST2 or --browser');
