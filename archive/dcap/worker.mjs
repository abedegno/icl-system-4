import {DiscMachine} from 'disc';

let site,user,outputs,command;
const account='GUEST2';
const defaults=['DCAPLIST','DCAPFILE','DCAPTAPE'];
function binary(d,name){
  d.connect(name,2);
  try {
    const at=site.windowFor(d.process);
    const header=new DataView(Uint8Array.from(d.get(at,16)).buffer);
    const end=header.getUint32(0),start=header.getUint32(4);
    if(start!==16||end<=start||end>65536)return null;
    return d.get(at+start,end-start);
  }finally{
    if(d.call(170,name))throw Error('Disconnect failed for '+name);
  }
}
self.onmessage=async ({data})=>{
  try{
    let reply;
    if(data.pack){
      site=new DiscMachine(data.pack,{accounts:['ECSC04',account],libraries:true});
      user=await site.login(account);
      reply=user.first;
    }else{
      const cmd=data.line.toUpperCase().trim().match(/^DCAPA\s*\(([A-Z0-9, ]*)\)$/);
      if(cmd&&command){
        const names=cmd[1].replaceAll(' ','').split(',');
        outputs=defaults.map((v,i)=>names[i+1]||v);
      }
      reply=user.enter(data.line);
    }
    const {prompt,message,waiting}=reply;
    command=waiting&&prompt.trim()==='COMMAND:';
    if(waiting)return postMessage({prompt,message,waiting});
    // Only inspect files once the command environment has finished.
    const d=user.director;
    const names=outputs||[['LISTING','DATA','TAPE'],defaults].find(([name])=>!d.call(172,name));
    const result={message,waiting,names};
    if(names){
      const [listing,,tape]=names;
      if(!d.call(172,listing)){
        const text=d.read(listing);
        if(text.startsWith('S'))result.listing=text.slice(1);
      }
      if(!d.call(172,tape))result.tape=binary(d,tape);
    }
    if(!d.call(172,'PPJOB'))result.job=binary(d,'PPJOB');
    if(!d.call(172,'PPROWS'))result.rows=binary(d,'PPROWS');
    site.close(account);
    result.image=site.image();
    postMessage(result,[result.image.buffer]);
  }catch(e){postMessage({error:e.message})}
};
