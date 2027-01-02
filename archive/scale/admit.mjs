// Compare the same admission policy without scanning for partial grants
// when partial grants are disabled. Do not change wheel advances or ordering.
export function shortcut(p){
 const before=p;
 p=p.replace(' ! Finish an outstanding partial allocation before taking another.',
 ` ! All grants are full in this mode. Skip the partial grant scan.
 ->full %if integer(s+84)<0`).replace(' first=integer(s+88)','full:\n first=integer(s+88)');
 if(p===before||!p.includes('->full'))throw Error('ADMIT changed');
 return p;
}
