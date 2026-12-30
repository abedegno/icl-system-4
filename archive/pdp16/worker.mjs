import {DiscMachine} from 'disc';

let site,user;
const account='GUEST2';
self.onmessage=async ({data})=>{
  try {
    let reply;
    if(data.pack){
      site=new DiscMachine(data.pack,{accounts:['CSDEPT',account],libraries:true});
      user=await site.login(account);
      reply=user.first;
    } else {
      reply=user.enter(data.line);
    }
    const {prompt,message,waiting}=reply;
    if(waiting) return postMessage({prompt,message,waiting});
    // Reading via Director requires the terminal to have returned to the subsystem.
    const files={};
    for(const id of ['WIRE','CHART','DUMP']){
      try {
        const text=user.director.read(id);
        if(text.startsWith('S')) files[id]=text.slice(1);
      } catch(e) {
        if(!e.message.startsWith('File not found')) throw e;
      }
    }
    site.close(account);
    const image=site.image();
    postMessage({message,waiting,files,image},[image.buffer]);
  } catch(e){ postMessage({error:e.message}); }
};
