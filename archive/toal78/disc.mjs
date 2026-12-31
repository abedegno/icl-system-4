import {StudentMachine,bootStudent} from './machine.mjs';
import {q} from '../../docs/runq.js';
import {flags} from '../../docs/states.js';
import {Director} from '../../docs/director.js';
import {Terminal} from '../../docs/terminal.js';
import {baseGLA} from '../../docs/shared-program.js';
import {catalogue,index,count,slotSize} from '../../docs/terminal-layout.js';
import {installDirector} from './disc-director.mjs';
import {users,segment,page,indexPage,area,string,name,initialise,insert,size,checkDisc} from './index78.mjs';

// Geometry of this trial pack. The standard terminal's scratch directory,
// eight-byte file prefixes and export cache occupy a separate compatibility
// area. Each sixteen-page body starts on a disc segment boundary.
const meta=n=>(area(n)+81)*segment;
// Keep the scratch export lists out of the resident Director's master
// segment. The compatibility area on disc has the same format in both kits.
const exportsAt=216*segment;
function backing(disc,n,job,save,resident=false) {
  const at=meta(n);
  const copy=(file,memory,len)=>{
    if(save) disc.set(job.subarray(memory,memory+len),file);
    else job.set(disc.subarray(file,file+len),memory);
  };
  copy(at+4096,resident?exportsAt:catalogue,count*slotSize);
  for(let i=4;i<count;i++) {
    const p=index+24*i, start=(48+i)*segment;
    copy(at+24*i,p,24);
    if(!job[p]) continue;
    // Service 162 can reserve another working slot. The first eight
    // bytes of that slot finish the first prefix-free disc segment.
    const info=new DataView(job.buffer,job.byteOffset+p,24);
    if(info.getUint32(16)===32) {
      const j=(info.getUint16(10)-index)/24;
      if(!Number.isInteger(j) || j<4 || j>=count || j===i) throw Error('Bad continuation slot');
      const next=(48+j)*segment;
      copy((area(n)+i+1)*segment-8,next,8);
      copy((area(n)+j)*segment,next+8,segment-8);
    }
    if(job[p]>8 || info.getUint32(20)!==start)
      throw Error('Bad working file slot');
    copy(at+2048+8*i,start,8);
    copy((area(n)+i)*segment,start+8,segment-8);
  }
}

// Import the existing guest-built distribution once. No emulator process
// or saved architectural state is serialised.
export async function formatAccounts(image,base,prepare,{accounts=users,ownerOnly=[]}={}) {
  const s=await bootStudent(image);
  if(prepare) await prepare(s);
  s.enter('QUIT');
  s.site.flush(s.director.process);
  const memory=s.director.process.memory;
  const disc=new Uint8Array(size);
  for(const n of users.keys()) {
    const id=image.selection[0];
    const names=image.selection.slice();
    names[1]='SS#BGLA';
    if(n) names[0]=accounts[0]+'.'+id;
    initialise(disc,n,names,accounts);
    const a=indexPage(disc,n);
    if(!n) {
      let i=count-1;
      while(i>=4 && memory[index+i*24]) i--;
      if(i<4) throw Error('No import slot');
      const p=index+i*24;
      string(memory,p,id,9);
      memory[p+15]=79;
      new DataView(memory.buffer,memory.byteOffset+p,24).setUint32(16,16);
      const saved=base??new Map(image.catalogue).get(id);
      memory.set(Uint8Array.from(atob(saved.slice(1)),c=>c.charCodeAt(0)),(48+i)*segment);
    } else {
      for(let i=4;i<count;i++) if([id,...ownerOnly].includes(name(memory,index+24*i)))
        memory.fill(0,index+24*i,index+24*i+20);
    }
    backing(disc,n,memory,true);
    for(let i=4;i<count;i++) {
      const key=name(memory,index+24*i);
      if(key) insert(a,key,area(n)+i,key===id);
    }
    insert(a,'SS#BGLA',area(n)+80);
  }
  checkDisc(disc,accounts);
  return disc;
}

export {Console78} from './console78.mjs';

export class DiscMachine extends StudentMachine {
  constructor(pack,{libraries=false,accounts=users,wide=false,maintenance=false,outputRdu=false,resident=false}={}) {
    if(pack.length!==size) throw Error('Incorrect pack length');
    if(resident && (!wide || !libraries)) throw Error('Resident extensions require the wide late-A disc');
    super(16,'INDEX',resident?pack:pack.subarray(0,16384),wide,resident);
    this.residentExtensions=resident;
    if(wide && !libraries) throw Error('Two-segment trial requires late-A library services');
    // Local maintenance drive. Only an offline, single-user wide boot
    // can write the six blocks following the index/initial loader block.
    if(maintenance && !wide) throw Error('Maintenance requires wide mode');
    if(outputRdu && !maintenance) throw Error('Output RDU requires maintenance boot');
    this.outputRdu=outputRdu;
    this.maintenance=maintenance;
    this.libraryWindows=libraries;
    // Enable zero-halfword and exponent overflow traps for the late-A library trial.
    if(libraries && !resident) {
      const v=new DataView(this.cpu.memory.buffer);
      v.setUint32(q('INITIAL'),v.getUint32(q('INITIAL'))|flags.illegal|flags.exponentOverflow);
    }
    this.accounts=accounts.slice();
    this.disc=Uint8Array.from(pack);
    if(resident){
      // Two scratch blocks in the file-store gap after the indexes.
      // The guest supplies both the disc byte address and core address.
      const start=this.cpu.startDevice;
      this.cpu.startDevice=selector=>{
        if(selector!==297 && selector!==298)return start(selector);
        const offset=this.cpu.regs[4],address=this.cpu.regs[5];
        if(this.cpu.state!==2 || (offset!==0xa000 && offset!==0xb000) ||
           (address!==0x34000 && address!==0x35000))return 3;
        const data=this.disc.subarray(offset,offset+page);
        const direction=selector===297?'in':'out';
        return this.cpu.store.transfer({selector,address,data,direction}).error?1:0;
      };
    }
    checkDisc(this.disc,this.accounts);
    // Install the ordinary manager and shared compiler before attaching
    // the account drive. No private interpreter or selection is supplied.
    const system=new Uint8Array(376000);
    system.set(pack.subarray(0,16384));
    system.set(pack.subarray(segment,segment+system.length-16384),16384);
    let binary='';
    for(let at=0;at<system.length;at+=8192)
      binary+=String.fromCharCode(...system.subarray(at,at+8192));
    this.systemImage=btoa(binary);
    new Director(this,[],undefined,this.systemImage);
    this.mount('#IMP918');
    if(!resident)this.indexIO('in');
    for(const n of users.keys()) for(let i=4;i<80;i++) {
      const b=area(n)+i;
      this.basefile.segments[b]=this.disc.subarray(b*segment,(b+1)*segment);
      if(!libraries) continue;
      // BASEFILE skips the prefix. Ordinary connected files include it.
      // Present a stable generation of each cold extent to the RDU.
      const raw=this.store.segments[b]=new Uint8Array(segment);
      const prefix=meta(n)+2048+i*8;
      raw.set(this.disc.subarray(prefix,prefix+8));
      raw.set(this.basefile.segments[b].subarray(0,segment-8),8);
    }
    this.sessions=new Map();
  }
  indexIO(direction) {
    for(const n of users.keys()) {
      const data=indexPage(this.disc,n);
      const address=this.indexFrames+n*page;
      if(this.cpu.store.transfer({selector:296,address,data,direction}).error)
        throw Error('Index transfer failed');
    }
  }
  prepareIndex(space,director,user,reader,slot) {
    const n=this.accounts.indexOf(user);
    if(n<0) throw Error('Unknown account');
    backing(this.disc,n,space,false,this.residentExtensions);
    if(this.residentExtensions) {
      const at=this.serviceImage.symbols.get('EXPORTS');
      const v=new DataView(space.buffer,space.byteOffset);
      if(v.getUint32(at)!==catalogue) throw Error('Unexpected export list address');
      v.setUint32(at,exportsAt);
    }
    if(this.maintenance) space.set(this.disc.subarray(segment,7*segment),232*segment);
    space.set(this.disc.subarray(96*segment,99*segment),220*segment);
    if(this.outputRdu) space.fill(0,238*segment,245*segment);
    const data=(area(n)+80)*segment;
    space.set(this.disc.subarray(data,data+segment),baseGLA);
    if(this.residentExtensions){
      if(slot!==32 || this.stationGate) throw Error('Incompatible resident Director configuration');
      // IPL fetched the pages. P2 selects the bank and installs the gates.
      return;
    }
    installDirector(this.serviceImage,space,director,n,reader,slot,this.libraryWindows,this.stationGate,this.fileSegment===128);
  }
  async login(user) {
    if(this.maintenance && user!==this.accounts[0]) throw Error('Maintenance boot');
    if(!this.accounts.includes(user)||this.sessions.has(user)) throw Error('Account unavailable');
    const terminal=new Terminal(JSON.stringify([['#SYS','V'+this.systemImage]]),false,this,user,'8.5');
    await terminal.line(user);
    const result=await terminal.line('DEMO');
    if(!result.startsWith('PROCESS STARTED')) throw Error(result);
    const d=terminal.director;
    const first=await d.scheduled('');
    if(!first.waiting) throw Error(first.message||'Login failed');
    this.sessions.set(user,d);
    return {director:d,first,enter:line=>d.continueInput(line)};
  }
  checkpoint(d) {
    if(this.maintenance) throw Error('Log off to save maintenance disc');
    const job=d.process;
    if(this.sessions.size!==1 || job.status!=='input' || !d.awaitingLine ||
       String.fromCharCode(...d.get(2459264,4))!=='CHK1')
      throw Error('No guest index barrier at this prompt');
    const n=this.accounts.findIndex(user=>this.sessions.get(user)===d);
    if(n<0) throw Error('Unknown session');
    this.flush(job);
    this.indexIO('out');
    const copy=this.disc.slice();
    backing(copy,n,job.memory,true,this.residentExtensions);
    copy.set(job.memory.subarray(baseGLA,baseGLA+segment),(area(n)+80)*segment);
    checkDisc(copy,this.accounts);
    return copy;
  }
  close(user) {
    const d=this.sessions.get(user);
    if(!d || d.process.status!=='input' || d.awaitingLine) throw Error('Log off before closing');
    // Local checkpoint entry. P2 builds the new page and owns the SFI.
    if(d.call(0,'INDEX')) throw Error('Index checkpoint failed');
    this.flush(d.process);
    const bytes=d.process.memory, n=this.accounts.indexOf(user);
    this.indexIO('out');
    backing(this.disc,n,bytes,true,this.residentExtensions);
    if(this.outputRdu){
      // The output drive has a 16 KiB startup track and six data blocks.
      // The account indices on the file store are outside this device.
      this.generatedRdu=bytes.slice(238*segment,245*segment);
    }else if(this.maintenance) this.disc.set(bytes.subarray(232*segment,238*segment),segment);
    this.disc.set(bytes.subarray(baseGLA,baseGLA+segment),(area(n)+80)*segment);
    this.endTerminal(d.process);
    this.sessions.delete(user);
    if(!this.sessions.size) this.basefile.unmount();
  }
  mountOutput(){
    const pack=this.image();
    if(!this.generatedRdu) throw Error('No offline output');
    pack.set(this.generatedRdu.subarray(0,16384));
    pack.set(this.generatedRdu.subarray(segment),segment);
    return pack;
  }
  image() {
    if(this.sessions.size) throw Error('Active users on disc');
    checkDisc(this.disc,this.accounts);
    return this.disc.slice();
  }
}
