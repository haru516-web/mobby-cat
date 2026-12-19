// 同じ計算を端末の作成画面と原画の特徴量作成で使う。
// 写真の画素は端末内の Canvas からだけ読み取る。
export const photoMatchSource = String.raw`
function matchDescribe(data,w,h,photo){
 const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
 const n=w*h,weights=new Float32Array(n),xs=new Float64Array(w),ys=new Float64Array(h);
 const border=new Map();
 if(photo){
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   if(x>2&&x<w-3&&y>2&&y<h-3)continue;
   const k=4*(y*w+x),key=[data[k]>>5,data[k+1]>>5,data[k+2]>>5].join(',');
   const a=border.get(key)||[0,0,0,0];
   for(let j=0;j<3;j++)a[j]+=data[k+j];a[3]++;border.set(key,a)
  }
 }
 const bg=[...border.values()].sort((a,b)=>b[3]-a[3]).slice(0,5).map(a=>a.slice(0,3).map(v=>v/a[3]));
 let total=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=y*w+x,k=4*i;
  if(data[k+3]<32)continue;
  let weight=data[k+3]/255;
  if(photo){
   const dx=(x-(w-1)/2)/(w/2),dy=(y-(h-1)/2)/(h/2);
   const dist=Math.min(...bg.map(c=>Math.hypot(data[k]-c[0],data[k+1]-c[1],data[k+2]-c[2])));
   weight*=Math.exp(-1.6*(dx*dx+dy*dy))*(.18+.82*clamp((dist-16)/68));
  }
  weights[i]=weight;xs[x]+=weight;ys[y]+=weight;total+=weight
 }
 if(!total)return null;
 const quantile=(a,p)=>{let sum=0;for(let i=0;i<a.length;i++){sum+=a[i];if(sum>=total*p)return i}return a.length-1};
 const lo=photo ? .07 : .025,hi=1-lo;
 const x0=quantile(xs,lo),x1=quantile(xs,hi),y0=quantile(ys,lo),y1=quantile(ys,hi);
 const hist=new Float64Array(12),zones=Array.from({length:6},()=>[0,0,0,0,0]);
 const addLinear=(offset,count,value,weight)=>{
  const t=clamp(value)*(count-1),j=Math.floor(t),f=t-j;
  hist[offset+j]+=weight*(1-f);if(j+1<count)hist[offset+j+1]+=weight*f
 };
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
  const i=y*w+x,k=4*i,wt=weights[i];if(!wt)continue;
  const r=data[k]/255,g=data[k+1]/255,b=data[k+2]/255;
  const max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min,l=(r+2*g+b)/4;
  const chroma=clamp((d/Math.max(.24,max)-.07)/.36);
  addLinear(0,4,l,wt*(1-chroma));
  if(d>0&&chroma){
   let hue=max===r?(g-b)/d:max===g?2+(b-r)/d:4+(r-g)/d;
   hue=((hue/6)%1+1)%1*8;const j=Math.floor(hue),f=hue-j;
   hist[4+j%8]+=wt*chroma*(1-f);hist[4+(j+1)%8]+=wt*chroma*f
  }
  const col=Math.min(1,Math.floor((x-x0)*2/Math.max(1,x1-x0+1)));
  const row=Math.min(2,Math.floor((y-y0)*3/Math.max(1,y1-y0+1)));
  const z=zones[row*2+col];z[0]+=wt*l;z[1]+=wt*clamp((.47-l)/.27);
  z[2]+=wt*clamp((l-.66)/.26);z[3]+=wt*(.5+(r-b)/2);z[4]+=wt
 }
 const sum=hist.reduce((a,b)=>a+b,0);if(!sum)return null;
 const pct=v=>Math.round(100*v);
 return [...Array.from(hist,v=>pct(v/sum)),...zones.flatMap(z=>z[4]?z.slice(0,4).map(v=>pct(v/z[4])):[50,25,25,50])]
}
function matchRank(query,items,signatures,fur){
 if(!query)return [];
 return items.map((item,index)=>{
  const s=signatures[item.id];if(!s||s.length!==query.length)return [index,Infinity];
  let color=0,spatial=0;
  for(let j=0;j<12;j++)color+=Math.abs(query[j]-s[j]);
  for(let j=12;j<36;j++)spatial+=Math.abs(query[j]-s[j])*(j%4===0?1.3:1);
  const furPenalty=fur&&item.tags.includes(fur) ? 0 : fur ? .045 : 0;
  return [index,.52*color/200+.48*spatial/259+furPenalty]
 }).sort((a,b)=>a[1]-b[1]||a[0]-b[0]).filter(p=>Number.isFinite(p[1])).map(p=>p[0])
}
`;
