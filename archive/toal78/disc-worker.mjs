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

let machine, session, user;
self.onmessage=async ({data})=>{
  try {
    let reply;
    if(data.pack) {
      const {DiscMachine}=await import(moduleURL('disc',data.imports));
      user=data.user;
      machine=new DiscMachine(data.pack);
      session=await machine.login(user);
      reply=session.first;
    } else {
      reply=session.enter(data.line);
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
