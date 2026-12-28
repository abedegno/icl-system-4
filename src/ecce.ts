// ECSC03.EDSRC21, 8 March 1977. The outer E command expects a later
// subsystem. Exercise EDINNER with its own input grammar and close operation.
import { compile918, compileArchive } from './imp-self.js';
import { editorDirector } from './paged-imp.js';
import type { Director } from './director.js';
import type { Process } from './timeshare.js';

const services = `%externalroutine prompt(%string(15) s)
printstring(s)
%end
%externalintegerfn testint(%integer c,%string(15) s)
! No operator interrupt pending in a batch of commands.
%result=0
%end
%endoffile`;
const main = `%begin
%externalroutinespec edinner(%integer i,n,j,k,p,%integername len)
%integer len,i
len=8192
edinner(147460,integer(147456),0,0,131072,len)
printsymbol(30)
%if len>0 %start
%cycle i=0,1,len-1
printsymbol(byteinteger(131072+i))
%repeat
%finish
%endofprogram`;

export async function ecce(d: Director, input: string, output: string, commands: string,
  run: (job: Process) => Promise<void>, bytes: Uint8Array) {
  const digest = await crypto.subtle.digest('SHA-256',new Uint8Array(bytes));
  const hash = Array.from(new Uint8Array(digest), n=>n.toString(16).padStart(2,'0')).join('');
  if (hash !== '00931e15beb0c1856808de85ca174b301a199a3c864e8dff363b9d72bdc4fbcd')
    throw Error('Unexpected EDSRC21 source');
  if (d.files().includes(output)) throw Error('Choose a new ECCE output file');
  function text(name: string) {
    const file = d.read(name);
    if (!file?.startsWith('S') || /[^\t\n -~]/.test(file)) throw Error('Expected ASCII text in '+name);
    return file.slice(1);
  }
  const original = text(input);
  if (original.length > 4096 || !original.endsWith('\n')) throw Error('Expected up to 4096 bytes ending in LF');
  // These two unused declarations would bring in dependencies of the outer command.
  const source = new TextDecoder().decode(bytes).split('%EXTERNALROUTINE E(')[0]
    .replace(/^%EXTERNALROUTINESPEC (MOVE|CHECKINNER).*$/gm,'')+'%ENDOFFILE\n';
  const libraries = [compileArchive(new TextEncoder().encode(source)), compile918(services)];
  const job = d.system.submit('ECCE', {...compile918(main), libraries}, text(commands));
  const end = editorDirector.symbols.get('ENDIN')!;
  // Preserve the stream end set by the job's input deck.
  job.terminal.set(editorDirector.bytes.subarray(0,end));
  job.terminal.set(editorDirector.bytes.subarray(end+4),end+4);
  new DataView(job.memory.buffer).setUint32(147456, original.length);
  job.memory.set(new TextEncoder().encode(original),147460);
  await run(job);
  const [log, result] = job.output.split('\x1e');
  if (!result) throw Error('ECCE closed without output');
  return log+'\n'+d.saveSource(output,result);
}
