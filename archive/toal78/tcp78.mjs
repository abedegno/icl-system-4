// Terminal-facing conventions from the User's Guide pp. 24–25 and
// January 1978 update. This is not a PDP-11 or an NCP packet decoder.
export class Tcp78 {
  mode='U';
  width=72;
  pads=0;
  column=0;
  set(key) {
    if(/^[ULG]$/.test(key)) this.mode=key;
    else if(/^P[0-9]$/.test(key)) this.pads=Number(key[1]);
    else if(key==='N' || key==='W') this.width=key==='N'?72:132;
    else return false;
    return true;
  }
  input(text) {
    let result='';
    for(const c of text) {
      if(c==='\t') {
        const stop=[6,9,12,15,18,40,45].find(n=>n>result.length);
        if(stop) result=result.padEnd(stop);
      } else result+=this.mode==='U'?c.toUpperCase():c;
    }
    return result;
  }
  output(text) {
    let result='';
    for(const c of text) {
      if(c==='\r' || c==='\n' || c==='\f') this.column=0;
      else if(c>=' ') {
        if(this.mode!=='G') {
          if(this.column>=this.width) {
            result+='\n';
            this.column=0;
          }
          if(!this.column) result+='\0'.repeat(this.pads);
        }
        this.column++;
      }
      result+=c;
    }
    return result;
  }
}
