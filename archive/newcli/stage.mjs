import assert from 'node:assert/strict';
import {area,indexPage,descriptor,segment} from '../toal78/index78.mjs';
// Stage source decks in existing slots of a disposable test pack.
// No executable objects or index selections are supplied by this adapter.
export function stage(raw,id,edit,n=0) {
  const p=Buffer.from(indexPage(raw,n)),slot=descriptor(p,id);
  assert.ok(slot,id);
  const start=p.readUInt16BE(slot+22)*4096;
  const head=(area(n)+81)*segment+2048+8*(start/segment-area(n));
  assert.equal(raw[head+4],83);
  const text=raw.toString('latin1',head+5,head+8)+raw.toString('latin1',start,start+raw.readUInt32BE(head)-4);
  const value=edit(text);
  if(value===undefined)return text;
  assert.ok(value.length<65529 && text!==value,id);
  raw.writeUInt32BE(value.length+1,head);
  raw.write(value.slice(0,3),head+5,'latin1');
  raw.write(value.slice(3),start,'latin1');
}
