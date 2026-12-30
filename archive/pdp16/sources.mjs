import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {join} from 'node:path';

export function sources(directory,fetchMissing=false,ids=['PDP16PD','ARTHUR','NEWSIMS','GRAPH16S']) {
  const rows=readFileSync('arch475.tsv','utf8').split('\n');
  const files={};
  let expected=0;
  for(const id of ids) {
    const row=rows.find(r=>r.startsWith('CSDEPT.'+id+'\t')).split('\t');
    expected+=Number(row[8]);
    const hashes=row.at(-1).split(';');
    for(const [i,url] of row.at(-2).split(';').entries()) {
      const filename=url.split('/').pop();
      const path=join(directory,filename);
      const download=fetchMissing && !existsSync(path);
      const bytes=download?execFileSync('curl',['-fsS','--max-time','45',url]):readFileSync(path);
      assert.equal(createHash('sha256').update(bytes).digest('hex'),hashes[i],filename);
      if(download) {
        mkdirSync(directory,{recursive:true});
        writeFileSync(path,bytes,{flag:'wx'});
      }
      files[filename.slice(0,-4)]=bytes.toString('latin1');
    }
  }
  assert.equal(Object.keys(files).length,expected);
  return files;
}
export function sample(text) {
  const lines=[];
  for(const line of text.split('\n')) {
    const m=/^\s*(\d+)    (.*)$/.exec(line);
    if(m && Number(m[1])===lines.length+1) lines.push(m[2]);
    if(lines.length===45) break;
  }
  assert.equal(lines.length,45);
  assert.equal(lines[44].trim(),'%ENDOFFILE');
  return lines.join('\n')+'\n';
}
export function experimentalSAM(source) {
  const original='%CONSTSTRING (8) DATA BUS';
  assert.equal(source.split(original).length,2);
  return source.replace(original,'%OWNSTRING (8) DATA BUS');
}
