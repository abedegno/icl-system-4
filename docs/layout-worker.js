import {Terminal} from './terminal.js';

let term;
function state(reply){
  if(term.phase!=='command')return {reply,phase:term.phase,prompt:term.prompt};
  const disc=term.snapshot();
  const texts=JSON.parse(disc).filter(([id,data])=>!id.startsWith('#')&&data.startsWith('S'));
  return {reply,phase:term.phase,prompt:term.prompt,disc,texts};
}
self.onmessage=async ({data})=>{
  try{
    if(data.boot){
      term=new Terminal(data.disc);
      await term.line('GUEST1');
      const reply=await term.line('DEMO');
      if(!data.disc){
        const response=await fetch('./layout-decks.json');
        if(!response.ok)throw Error('Cannot read LAYOUT sources');
        for(const [name,text] of Object.entries(await response.json()))term.director.saveSource(name,text);
      }
      postMessage(state(reply));
    }else{
      const reply=await term.line(data.line);
      postMessage(state(reply));
    }
  }catch(e){postMessage({error:e.message});}
};
