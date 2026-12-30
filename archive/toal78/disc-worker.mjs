// Resolve the acyclic disc imports in the worker’s own origin so a saved
// file can run without a server. Each login gets a fresh worker.
const urls=new Map();
function moduleURL(name,imports) {
  if(!urls.has(name)) {
    const bytes=Uint8Array.from(atob(imports[name].split(',')[1]),c=>c.charCodeAt(0));
    const source=new TextDecoder().decode(bytes).replace(/from '([\w.-]+)'/g,
      (match,key)=>key in imports ? "from '"+moduleURL(key,imports)+"'" : match);
    urls.set(name,URL.createObjectURL(new Blob([source],{type:'text/javascript'})));
  }
  return urls.get(name);
}

let machine, session, user, tty;
self.onmessage=async ({data})=>{
  try {
    let reply;
    if(data.pack) {
      const {DiscMachine,Console78}=await import(moduleURL('disc',data.imports));
      user=data.user;
      machine=new DiscMachine(data.pack);
      session=await machine.login(user);
      tty=new Console78(machine,session.director,chunk=>self.postMessage({chunk}));
      tty.onSave=checkpoint=>self.postMessage({checkpoint});
      tty.notice=notice=>self.postMessage({notice});
      reply=session.first;
    } else if(data.readInterrupt) {
      const key=data.readInterrupt;
      if(/^[ACQH]$/.test(key)) reply=await tty.interruptWait(key);
      else {
        const problem=tty.interrupt(key);
        if(problem) tty.notice(problem);
      }
      if(!reply) {
        if(/^[ACQH]$/.test(key)) tty.notice('This disc lacks the interruptible input adapter');
        self.postMessage({waiting:true,message:'',prompt:data.prompt});
        return;
      }
    } else if(data.interrupt) {
      const problem=tty?.interrupt(data.interrupt) ?? 'No active console';
      if(problem) self.postMessage({notice:problem});
      return;
    } else {
      reply=await tty.enter(data.line,data.em);
    }
    const {waiting,message,prompt}=reply;
    if(waiting) self.postMessage({waiting,message,prompt});
    else {
      machine.close(user);
      self.postMessage({waiting,message,pack:machine.image()});
    }
  } catch(error) {
    self.postMessage({error:error.message});
  }
};
