// Report 2 logical addresses only. Device labels and parity origin are local.
// A page can span tracks. Do not infer any physical record numbering.
export function quadrantPage(quadrant,page,cylinders){
 if(!Number.isInteger(quadrant)||quadrant<0||quadrant>=4||
    !Number.isInteger(page)||page<0||![1023,1024].includes(cylinders))throw RangeError('Invalid disc address');
 const device=quadrant>>1,cylinder=2*Math.floor(page/80)+(quadrant&1);
 if(cylinder>=cylinders)throw RangeError('Beyond cylinder count');
 return {device,cylinder,slot:page%80};
}
