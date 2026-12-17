export const BAYER = [
 [0,48,12,60,3,51,15,63],[32,16,44,28,35,19,47,31],
 [8,56,4,52,11,59,7,55],[40,24,36,20,43,27,39,23],
 [2,50,14,62,1,49,13,61],[34,18,46,30,33,17,45,29],
 [10,58,6,54,9,57,5,53],[42,26,38,22,41,25,37,21]
];
export const COLORS=["#FFFFFF","#E0F2FF","#B9DCFF","#83BAFF","#4E9CF2"];
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
export function densityAt(u:number,v:number,x:number,y:number,t:number){
 const edge=Math.min(u,v,1-u,1-v);
 const n=.5+.25*Math.sin(u*13+v*8+t+Math.sin(v*7-t))+.25*Math.cos(v*13-u*6-t*.8);
 return clamp(Math.exp(-edge*8)*.58+.42*clamp(n)**3+.14*Math.sin(x*12.9898+y*78.233+t*.6));
}
export function visibleBounds(q:readonly {x:number;y:number}[],w:number,h:number,clip?:{left:number;top:number;right:number;bottom:number}){
 if(!q.length||q.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)))return null;
 const left=Math.max(0,clip?.left??0,Math.floor(Math.min(...q.map(p=>p.x))));
 const top=Math.max(0,clip?.top??0,Math.floor(Math.min(...q.map(p=>p.y))));
 const right=Math.min(w,clip?.right??w,Math.ceil(Math.max(...q.map(p=>p.x))));
 const bottom=Math.min(h,clip?.bottom??h,Math.ceil(Math.max(...q.map(p=>p.y))));
 return right>left&&bottom>top?{left,top,right,bottom}:null;
}
