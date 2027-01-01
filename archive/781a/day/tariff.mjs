// Independent comparison using real arithmetic and millipence.
export function price({rate,ticks,turns,seconds,units,priority,kind}){
 if(kind===3)return rate?150*turns+75*units:3450*(.23*turns+.14*units);
 const t=ticks/131072;
 if(rate)return 200*(priority===6?Math.min(8,rate):rate)*(t+turns/256)+1000*units/128;
 return 3450*((priority===7?1/3:1)*(t+turns/250+seconds/50)+units/300);
}
