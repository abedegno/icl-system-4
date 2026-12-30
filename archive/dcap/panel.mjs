const $=s=>document.querySelector(s);
const imports=JSON.parse($('#modules').textContent);
const paper=$('#paper'),input=$('#line'),prompt=$('label'),source=$('#source');
const original=SOURCE_DATA;
source.value=original;
const setup=['APPENDLIB(ECSC04.DESIGN)','.CPULIMIT(5,0)'];
const command=name=>'DCAPA('+name+',LISTING,DATA,TAPE)';
$('#steps').textContent=[...setup,command('DEMULT')].join('\n');
let worker,saved,reopened,queue=[],waiting=false,fresh=false,started=false,timer;
function controls(status){
 $('#state').textContent=status;
 input.disabled=$('form button').disabled=!waiting||queue.length>0;
 $('#run').disabled=!fresh||!waiting||!!input.value;
 $('#submit').disabled=!worker||(!waiting&&!saved)||queue.length>0;
 $('#save').disabled=!saved;
}
function print(text){
 paper.textContent+=text;
 paper.scrollTop=paper.scrollHeight;
}
function fail(text){
 clearInterval(timer);waiting=false;queue=[];
 controls('Machine stopped');$('#note').textContent=text+' Restart to try again.';
}
function send(line){
 if(!waiting)return;
 if(!/^[ -~]{0,767}$/.test(line)){controls('Use up to 767 ASCII characters');return}
 waiting=fresh=false;started=true;
 print(prompt.textContent+' '+line+'\n');
 input.value=prompt.textContent='';
 const title='Running '+line.slice(0,24);
 const start=Date.now();
 controls(title+'…');
 timer=setInterval(()=>controls(title+' · '+Math.floor((Date.now()-start)/1000)+' s'),1000);
 worker.postMessage({line});
}
function download(name,data){
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([data],{type:'application/octet-stream'}));
 a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);
}
function file(label,name,data){
 const b=document.createElement('button');
 b.textContent=label;b.className='secondary';b.onclick=()=>download(name,data);
 $('#files').append(b);
}
function punchRoute(r){
 const route=$('#route'),jobs=$('#jobs');
 $('#spool').hidden=false;
 function action(label,line){
   const button=document.createElement('button');
   button.textContent=label;
   button.onclick=()=>boot(new Blob([saved]),null,line);
   jobs.append(button);
 }
 const name=r.names[2];
 if(!r.job&&!r.rows){
   route.textContent='DCAP finished. Inspect the file directly or queue a copy for one of the two documented punch modes.';
   if(['TAPE','DCAPTAPE'].includes(name)){
     for(const mode of ['.PP','.BPP'])action('Queue '+mode,'QUEUEPP('+name+','+mode+')');
   }else route.textContent='Queue automation needs TAPE or DCAPTAPE. The file is available for direct inspection.';
   return r.tape;
 }
 const mode=[null,'.PP','.BPP'][r.job?.[0]];
 const same=b=>b.length===r.tape.length&&b.every((v,i)=>v===r.tape[i]);
 if(!mode||!same(r.job.subarray(1)))throw Error('Queue snapshot does not match the guest file');
 if(!r.rows){
   route.textContent='PPJOB · '+mode+' · '+r.tape.length+' bytes queued on disc. Save and reopen to retain the job, or process it now.';
   action('Process queued job','DEMONPP');
   return null;
 }
 const strip=punchStrip(r.rows);
 const tape=readStrip(strip,mode);
 if(!same(tape))throw Error('Punch readback differs from DCAP output');
 file('Punched bytes','PPROWS.bin',r.rows);
 file('Hole pattern','PPROWS.txt',strip);
 route.textContent='PPJOB → PPROWS → WWM-600 · '+mode+' · '+tape.length+' rows verified. The pointer now follows the strip readback. Restart for a new job.';
 return tape;
}
function results(r){
 if(reopened)$('#note').textContent='Showing files from the reopened disc. These may be from a previous run.';
 if(r.listing){
   file('Listing',r.names[0]+'.txt',Uint8Array.from(r.listing,c=>c.charCodeAt(0)));
   const b=document.createElement('button');b.className='secondary';
   const log=paper.textContent;
   b.textContent='Read listing';
   b.onclick=()=>{
     const listing=b.textContent==='Read listing';
     paper.textContent=listing?r.listing:log;paper.scrollTop=listing?0:paper.scrollHeight;
     b.textContent=listing?'Terminal':'Read listing';
   };
   $('#files').append(b);
 }
 if(r.tape)file('Paper tape',r.names[2]+'.tap',r.tape);
 if(!r.listing||!r.tape){
   $('#summary').textContent='No complete tape and listing pair.';
   if(r.listing)$('#note').textContent='Read the listing for guest diagnostics.';
   return;
 }
 try{
   const tape=punchRoute(r);
   if(!tape){
     $('#summary').textContent='Awaiting punch output';
     return;
   }
   const wires=decode(tape,r.listing);
   draw(wires,tape);
   const warnings=r.listing.match(/^ *(\d+) WARNINGS/m);
   $('#summary').textContent=wires.length+' wires · '+new Set(wires.map(w=>w.net)).size+
     ' nets · '+r.tape.length+' tape bytes'+(warnings?' · '+warnings[1]+' warnings':' · incomplete listing');
   const rows=['wire,net,listing_from,listing_to,layer,length_inches,first_post,second_post,first_x,first_y,second_x,second_y'];
   for(const w of wires)rows.push([w.id,w.net,w.from.name,w.to.name,w.layer,w.length,w.first.name,w.second.name,w.first.x,w.first.y,w.second.x,w.second.y].join(','));
   file('Wire list','wires.csv',rows.join('\n')+'\n');
 }catch(e){$('#summary').textContent='Diagram unavailable';$('#note').textContent=e.message;}
}
function draw(wires,tape){
 const svg=$('svg'),body=$('tbody'),posts=new Map();
 function shape(tag,attrs,text){
   const el=document.createElementNS(svg.namespaceURI,tag);
   for(const [key,v] of Object.entries(attrs))el.setAttribute(key,v);
   if(text)el.textContent=text;
   svg.append(el);return el;
 }
 const lines=[],rows=[];
 function choose(n){
   machine.hidden=true;pointer.style.display='none';
   $('#browse').hidden=false;$('#start').textContent='Start WWM-600';
   lines.forEach(line=>line.style.visibility='');
   svg.classList.toggle('active',n>=0);
   lines.forEach((line,i)=>{
     line.classList.toggle('chosen',i===n);rows[i].classList.toggle('chosen',i===n);
   });
   const w=wires[n];
   $('#detail').textContent=w?'Wire '+w.id+' · '+w.first.name+' → '+w.second.name+' · '+w.length.toFixed(1)+' in':'All signal wires';
   $('#prev').disabled=n<=0;
   $('#next').disabled=n===wires.length-1;
   $('#prev').onclick=()=>choose(n-1);$('#next').onclick=()=>choose(n+1);
 }
 const chips=new Set();
 for(const w of wires)for(const p of [w.first,w.second]){
   posts.set(p.name,p);
   if(p.name.includes('.'))chips.add(p.name.split('.')[0]);
 }
 const height=Math.max(320,...Array.from(posts.values(),p=>p.y+40));
 svg.setAttribute('viewBox','0 0 660 '+(height+30));
 for(const id of chips){
   const x=42+220*Number(id[1]),y=height-80-'ABC'.indexOf(id[0])*120;
   shape('rect',{x:x-12,y:y-43,width:144,height:86,fill:'#e1e9df',rx:4});
   shape('text',{x:x+60,y:y+5},id);
 }
 for(const [i,w] of wires.entries()){
   const a=w.first,b=w.second;
   const line=shape('line',{x1:a.x+42,y1:height-a.y,x2:b.x+42,y2:height-b.y,class:w.layer});
   line.onclick=()=>choose(i);lines.push(line);
   const row=body.insertRow();rows.push(row);
   const button=document.createElement('button');
   button.textContent=w.id;button.onclick=()=>choose(i);row.insertCell().append(button);
   for(const v of [w.net,a.name+' → '+b.name,w.layer,w.length.toFixed(1)])row.insertCell().textContent=v;
 }
 for(const p of posts.values()){
   const x=p.x+42,y=height-p.y,n=p.name.split('.')[1];
   shape('circle',{cx:x,cy:y,r:4});
   shape('text',{x:n?x:x-18,y:y+(n?(+n<=7?18:-10):5)},n||p.name);
 }
 // The operator confirms each hand wrap. Only completed wires are visible.
 const pointer=shape('path',{d:'M-13 0H13 M0 -13V13',stroke:'#ad2a13','stroke-width':3,'pointer-events':'none'});
 const advance=$('#advance'),status=$('#position'),machine=$('#machine');
 let reader,step,completed;
 const single=$('#byte');
 // Inspect the two possible punch payloads without changing reader state.
 const slider=$('#row'),canvas=$('#holes'),ctx=canvas.getContext('2d');
 slider.max=tape.length;
 $('#difference').textContent=tape.reduce((n,b)=>n+(ppByte(b)!==b),0)+' of '+tape.length+' rows differ on this tape.';
 function compare(index){
   slider.value=index+1;
   const byte=tape[index];
   const hex=n=>n.toString(16).toUpperCase().padStart(2,'0');
   $('#compare').textContent='Row '+(index+1)+' · '+(byte===13?'CR':String.fromCharCode(byte))+' · .PP '+hex(ppByte(byte))+' · .BPP '+hex(byte)+' (hex)';
   ctx.clearRect(0,0,canvas.width,canvas.height);
   // Both strips have the reference edge at the top. Scale in pixels/mm.
   const scale=8,pitch=scale*2.54;
   ctx.font='18px monospace';ctx.textAlign='center';
   for(const [name,left,convert] of [['.PP',50,ppByte],['.BPP',418,b=>b]]){
     ctx.fillStyle='#fff';ctx.fillText(name,left+pitch*7.5,19);
     for(const track of tracks)ctx.fillText(track.name,left-20,36+track.mm*scale);
     for(let i=-7;i<=7;i++){
       const pos=index+i;
       if(pos<0||pos>=tape.length)continue;
       const code=convert(tape[pos]),x=left+(i+7.5)*pitch;
       ctx.fillStyle=i===0?'#ffb377':'#ede0b8';
       ctx.fillRect(x-pitch/2,30,pitch+.3,25.4*scale);
       ctx.fillStyle='#122921';
       for(const t of tracks)if(!t.mask||(code&t.mask)){
         ctx.beginPath();ctx.arc(x,30+t.mm*scale,t.diameter*scale/2,0,Math.PI*2);ctx.fill();
       }
     }
   }
 }
 slider.oninput=()=>compare(Number(slider.value)-1);
 function trace({offset,buffer}){
   compare(offset);
   const value=tape[offset];
   $('#counter').textContent='Byte '+(offset+1)+' / '+tape.length;
   $('#bits').textContent='0x'+value.toString(16).toUpperCase().padStart(2,'0')+' · '+value.toString(2).padStart(8,'0');
   $('#partial').textContent=buffer+(value===13?'↵':'');
   const strip=$('#strip');
   strip.replaceChildren();
   for(let i=offset-7;i<=offset+7;i++){
     const cell=document.createElement('span');
     if(i===offset)cell.className='head';
     if(i>=0&&i<tape.length)cell.textContent=tape[i]===13?'↵':String.fromCharCode(tape[i]);
     strip.append(cell);
   }
 }
 function position(byByte=false){
   let frame;
   do{frame=reader.next().value}while(!byByte&&!frame.stop);
   trace(frame);
   step=frame.stop;
   if(!step){
     advance.textContent='Finish reading block';
     status.textContent='Reading · pointer held';
     return;
   }
   const {x,y,type,record,id}=step;
   pointer.setAttribute('transform','translate('+(42+x)+' '+(height-y)+')');
   $('#record').textContent=record+'  ·  X '+x+'  Y '+y;
   advance.disabled=single.disabled=type==='end';
   single.textContent=type==='first'||type==='second'?'Confirm and read one byte':'Read one byte';
   if(type==='end'){
     status.textContent='End of tape · '+completed+' wires completed';
     advance.textContent='Finished';
   }else if(type==='zero'){
     status.textContent='X Y ZERO · Pointer at origin';
     advance.textContent='Read next record';
   }else{
     const w=wires[completed];
     const length=w.length.toFixed(1)+' in';
     const action=type==='first'?(step.inches===null?'SONALERT · check listing for '+length:'Select '+step.inches.toFixed(1)+' in'):'Second end';
     status.textContent='Wire '+id+' · '+action+' · '+w[type].name+' · '+(w.layer==='B'?'bottom':'top')+' wrap';
     advance.textContent=type==='first'?'Confirm first wrap':'Confirm second wrap';
   }
 }
 function feed(byByte){
   if(step?.type==='second')lines[completed++].style.visibility='';
   position(byByte);
 }
 advance.onclick=()=>feed(false);
 single.onclick=()=>feed(true);
 $('#start').onclick=()=>{
   choose(-1);
   reader=feedWWM(tape);completed=0;
   lines.forEach(line=>line.style.visibility='hidden');
   machine.hidden=false;pointer.style.display='';
   $('#browse').hidden=true;
   $('#start').textContent='Rewind';
   position();
 };
 $('#leave').onclick=()=>choose(-1);
 $('#drawing').hidden=false;$('#guide').hidden=true;
 $('#all').onclick=()=>choose(-1);choose(-1);
}
function display({data:r}){
 clearInterval(timer);
 if(r.error)return fail(r.error);
 print(r.message||'');
 waiting=r.waiting;prompt.textContent=(r.prompt||'').trim();
 if(!waiting){
   queue=[];saved=r.image;controls('Logged off');results(r);return;
 }
 if(queue.length){
   const [expected,line,ack=""]=queue.shift();
   if(prompt.textContent===expected&&(!started||r.message.trim()===ack)){send(line);return}
   queue=[];controls('Sequence paused · check terminal');return;
 }
 controls('Waiting for input');
}
function sequence(edited){
 queue=setup.map(line=>['COMMAND:',line]);
 if(edited){
   queue.push(['COMMAND:','NEW(CIRCUIT)']);
   for(const line of edited)queue.push(['Source:',line]);
   queue.push(['Source:','.END']);
 }
 queue.push(['COMMAND:',command(edited?'CIRCUIT':'DEMULT'),edited?'CIRCUIT saved':'']);
}
$('#run').onclick=()=>{sequence();send(queue.shift()[1])};
$('form').onsubmit=e=>{e.preventDefault();send(input.value)};
input.oninput=()=>controls('Waiting for input');
$('#edit').onclick=()=>{$('#editor').hidden=!$('#editor').hidden;if(!$('#editor').hidden)source.focus()};
$('#restore').onclick=()=>{source.value=original};
$('#submit').onclick=()=>{
 const text=source.value.replace(/\n$/,'');
 const lines=text.split('\n');
 if(!text||text.length>=4096||lines.some(s=>!/^[ -~]{0,80}$/.test(s)||s==='.END')){
   $('#note').textContent='Use 1–4096 ASCII bytes including newlines, at most 80 characters per line. The terminal supplies .END.';return;
 }
 if(fresh){$('#note').textContent='';sequence(lines);send(queue.shift()[1]);}
 else boot(null,lines);
};
async function boot(file,edited,job){
 if(!job&&started&&!confirm('Restart the machine and discard unsaved guest files?'))return;
 worker?.terminate();clearInterval(timer);
 worker=saved=null;started=waiting=false;fresh=!file;reopened=!!file&&!job;queue=[];
 if(edited)sequence(edited);
 if(job)queue=[['COMMAND:',job],['COMMAND:','QUIT']];
 $('#spool').hidden=true;$('#jobs').replaceChildren();$('#route').textContent='';
 input.value=prompt.textContent=paper.textContent=$('#note').textContent='';
 $('#files').replaceChildren();$('tbody').replaceChildren();$('svg').replaceChildren();
 $('#drawing').hidden=true;$('#guide').hidden=false;
 $('#summary').textContent=job?'Guest processing '+job:file?'Enter QUIT to inspect saved outputs.':'Waiting for a guest tape and listing.';
 controls('Booting the 4/75…');
 $('#open').disabled=$('#reset').disabled=true;
 try{
    if(file && file.size!==PACK_SIZE)throw Error('Unexpected disc size');
    const stream=file?file.stream():new Blob([Uint8Array.from(atob('PACK_DATA'),c=>c.charCodeAt(0))])
      .stream().pipeThrough(new DecompressionStream('gzip'));
    const pack=new Uint8Array(await new Response(stream).arrayBuffer());
    function bootstrap(){
      self.onmessage=async ({data:{imports,pack}})=>{
        try {
          const urls=new Map();
          function url(key) {
            if(!urls.has(key)){
              const bytes=Uint8Array.from(atob(imports[key].split(',')[1]),c=>c.charCodeAt(0));
              const src=new TextDecoder().decode(bytes).replace(/from '([\w.-]+)'/g,
                (m,k)=>Object.hasOwn(imports,k)?"from '"+url(k)+"'":m);
              urls.set(key,URL.createObjectURL(new Blob([src],{type:'text/javascript'})));
            }
            return urls.get(key);
          }
          await import(url('entry'));
          self.onmessage({data:{pack}});
        } catch(err){postMessage({error:err.message});}
      };
    }
    const loader='('+bootstrap.toString()+')()';
    const entry=URL.createObjectURL(new Blob([loader],{type:'text/javascript'}));
    worker=new Worker(entry);
    URL.revokeObjectURL(entry);
    worker.onmessage=display;
    worker.onerror=e=>fail(e.message || 'Cannot start worker');
    worker.postMessage({imports,pack},[pack.buffer]);
 }catch(e){fail(e.message)}
 finally{$('#open').disabled=$('#reset').disabled=false}
}
$('#reset').onclick=()=>boot();
$('#save').onclick=()=>download('dcap.disc',saved);
$('#open').onclick=()=>$('#file').click();
$('#file').onchange=e=>{const f=e.target.files[0];if(f)boot(f);e.target.value=''};
boot();
