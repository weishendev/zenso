{
const $=i=>document.getElementById(i),root=document.documentElement,{PI,sin,cos,abs,min,max,floor,round,hypot,sqrt}=Math,TAU=PI*2;
const still=matchMedia('(prefers-reduced-motion:reduce)');
const BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(v=>(v+.5)/16),bay=(x,y)=>BAYER[(y&3)*4+(x&3)];
const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const hash=(a,b)=>{let h=Math.imul(a+101,374761393)+Math.imul(b+57,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
const clamp=(v,a,b)=>max(a,min(b,v)),ss=v=>{v=clamp(v,0,1);return v*v*(3-2*v)};
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const PAL={
 night:{sky:['#070618','#120b33','#2b1150','#5c1a63','#a32a63'],far:['#1c1145','#24134a','#180e38'],mid:['#160c30','#1b0f36'],lit:['#ffc23d','#ff7a4d','#2fe0c0','#ff4f9a'],litP:.3,
  wall:['#3a1a3f','#1d2a4c','#45182f','#23234f'],trim:'#66305c',dark:'#0f0a20',glass:'#141230',warm:['#ffb02e','#ff8a3c','#ffd977'],road:'#0d0a1c',roof:['#0f5f5a','#178f80'],roofHi:'#ffc23d',post:'#b01c2c',postHi:'#ec4038',
  ring:['#3d0c2c','#7d1238','#cf2032','#ff5a2a','#ffb02e','#fff0a8'],rim:'#2fe0c0',halo:'#ff3d5e',rain:'#7f8fd6',refl:.5,car:['#2fe0c0','#ff4f9a']},
 day:{sky:['#2f8f98','#64b3a6','#a9d0ae','#f3dda0','#ffbd7a'],far:['#8fb9a8','#a3bfa0','#7faea4'],mid:['#6d8f95','#7c8c8f'],lit:['#ffe9a8','#d9eed8','#fff3d0','#ffd08a'],litP:.4,
  wall:['#d0654f','#3f958f','#dc9f3e','#c25a72'],trim:'#ffe3b0',dark:'#4a2238',glass:'#2f5a68',warm:['#ffd977','#ffcf8a','#fff0c0'],road:'#6b4a55',roof:['#0c6f6b','#22a090'],roofHi:'#ffd24d',post:'#b8202c',postHi:'#f04a3a',
  ring:['#2c1030','#571436','#97182f','#d02c2c','#ee5c2c','#ffcf5a'],rim:'#35162a',halo:'#fff3d0',rain:null,refl:.34,car:['#d02c2c','#35162a']}};
let P,theme;
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=max(1,w);c.height=max(1,h);const x=c.getContext('2d',{willReadFrequently:false});x.imageSmoothingEnabled=false;return[c,x]};
const R=(g,c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(round(x),round(y),round(w),round(h))};

/* ---------- sprites ---------- */
const glyphs={};
function glyph(ch){
  if(glyphs[ch])return glyphs[ch];
  const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d',{willReadFrequently:true});
  x.font="128px Signs";x.textBaseline='alphabetic';x.fillText(ch,0,112);
  const d=x.getImageData(0,0,128,128).data,out=[];
  for(let i=0;i<256;i++)if(d[(((i>>4)*8+4)*128+(i&15)*8+4)*4+3]>120)out.push([i&15,i>>4]);
  return glyphs[ch]=out;
}
function text(g,s,x,y,col,vert,k=1){g.fillStyle=col;[...s].forEach((ch,i)=>{for(const[a,b]of glyph(ch))g.fillRect(x+a*k+(vert?0:i*17*k),y+b*k+(vert?i*17*k:0),k,k)})}
function glow(g,cx,cy,rx,ry,col,s){g.fillStyle=col;cx=round(cx);cy=round(cy);for(let y=-ry;y<=ry;y++)for(let x=-rx;x<=rx;x++){const d=hypot(x/rx,y/ry);if(d<1&&bay(cx+x&3,cy+y&3)<(1-d)*(1-d)*s)g.fillRect(cx+x,cy+y,1,1)}}
function lantern(g,x,y,lit=1){
  R(g,'#ffc23d',x+3,y,5,1);R(g,'#8f1322',x+2,y+1,7,8);R(g,'#8f1322',x,y+3,11,4);R(g,'#d9232e',x+1,y+2,9,6);
  R(g,lit?'#ff6a2c':'#ec4038',x+3,y+2,5,6);R(g,lit?'#ffd977':'#ff8a5a',x+4,y+3,2,4);R(g,'#ffc23d',x+3,y+9,5,1);R(g,'#d9232e',x+5,y+10,1,4);R(g,'#ffc23d',x+5,y+12,1,1);
}
function roof(g,cx,y,w,h){
  for(let r=0;r<h;r++){const hw=round(w/2*(.62+.38*(r/(h-1))**1.7));for(let x=-hw;x<=hw;x++){g.fillStyle=r===0?P.roofHi:(x+200)%4===0?P.roof[1]:r===h-1?P.dark:P.roof[0];g.fillRect(cx+x,y+r,1,1)}}
  for(const s of[-1,1]){const e=cx+s*round(w/2);[[0,-1],[1,-2],[2,-2],[3,-4],[4,-5]].forEach(([a,b])=>{R(g,P.roof[1],e+s*a-(s<0?1:0),y+h+b,2,2)});R(g,P.roofHi,e+s*5-(s<0?1:0),y+h-7,2,2)}
}
function gate(g,cx,G,w){
  const k=w/150,sw=round(w*.30),mw=round(w*.36),H=56;
  const ps=[-w*.47,-w*.2,w*.2,w*.47].map(v=>round(cx+v));
  ps.forEach((x,i)=>{const h=i===0||i===3?H-17:H-5;R(g,P.post,x-3,G-h,6,h);R(g,P.postHi,x-3,G-h,2,h);R(g,P.dark,x+2,G-h,1,h);R(g,'#8a7f8f',x-5,G-6,10,6);R(g,'#c9bccb',x-5,G-6,10,1);R(g,'#ffc23d',x-3,G-h+12,6,1)});
  for(const s of[-1,1]){const c=round(cx+s*w*.335);R(g,P.post,c-sw/2,G-H+20,sw,9);R(g,'#ffc23d',c-sw/2,G-H+20,sw,1);R(g,'#ffc23d',c-sw/2,G-H+28,sw,1);for(let x=-sw/2+3;x<sw/2-2;x+=5)R(g,P.roof[1],c+x,G-H+23,3,3);roof(g,c,G-H+9,sw+12,10)}
  R(g,P.post,cx-mw/2-4,G-H+2,mw+8,22);R(g,'#ffc23d',cx-mw/2-4,G-H+23,mw+8,1);
  R(g,'#ffc23d',cx-28,G-H+2,56,20);R(g,P.dark,cx-27,G-H+3,54,18);text(g,'牛車水',cx-25,G-H+4,'#ffd977');
  roof(g,cx,G-H-12,mw+24,13);R(g,P.roof[0],cx-9,G-H-15,18,3);R(g,P.roofHi,cx-2,G-H-19,4,5);R(g,P.roofHi,cx-10,G-H-16,20,1);
}
/* signs: one canvas lit, one unlit */
const signs=[];
function sign(g,list,s,x,y,col,ink){
  const n=[...s].length,w=20,h=n*17+5;
  R(g,P.dark,x-3,y+4,3,1);R(g,P.dark,x-3,y+h-5,3,1);
  const draw=(c,on)=>{const e=on?col:P.trim;R(c,e,1,0,w-2,h);R(c,e,0,1,w,h-2);R(c,on?ink:P.dark,2,2,w-4,h-4);text(c,s,2,3,on?(ink===P.dark?col:'#fff3d0'):P.trim,true)};
  if(theme==='night')glow(g,x+w/2,y+h/2,24,round(h/2)+16,col,.75);
  const[on,a]=mk(w,h),[off,b]=mk(w,h);draw(a,1);draw(b,0);
  if(list)list.push({x,y,on,off,bad:hash(x,y)>.72});else g.drawImage(on,x,y);
}
/* one shophouse; side=1 has its signs to the right */
function house(g,x,top,w,G,seed,o={}){
  const r=rng(seed),wall=o.wall||P.wall[seed%4],fh=30,shop=o.noShop?0:36;
  R(g,wall,x,top,w,G-top);R(g,P.trim,x,top,w,3);R(g,P.dark,x,top+3,w,1);
  for(let y=top+5;y<G-shop;y+=3)for(let i=0;i<w/14;i++)R(g,P.dark,x+floor(r()*w),y,r()<.5?2:1,1);
  const n=max(1,floor((w-4)/17)),gap=(w-n*11)/(n+1);
  for(let y=top+9;y+20<G-shop;y+=fh){
    R(g,P.trim,x,y+20,w,1);R(g,P.dark,x,y+21,w,1);
    for(let i=0;i<n;i++){const X=round(x+gap+i*(11+gap)),lit=r()<.55;
      R(g,P.trim,X-1,y-1,13,18);R(g,lit?P.warm[floor(r()*3)]:P.glass,X,y,11,16);
      if(lit){if(r()<.4){R(g,P.dark,X+3,y+7,5,9);R(g,P.dark,X+4,y+4,3,3)}else if(r()<.5)R(g,'#d9232e',X,y,3,16),R(g,'#d9232e',X+8,y,3,16)}
      else for(let q=2;q<16;q+=3)R(g,wall,X+1,y+q,9,1);
      R(g,P.trim,X+5,y,1,16);R(g,P.trim,X,y+6,11,1);
      const t=r();
      if(t<.22){R(g,'#9d93a8',X,y+17,11,7);R(g,'#6a6078',X,y+23,11,1);R(g,P.dark,X+2,y+19,4,3);R(g,'#c9bccb',X+8,y+19,2,1)}
      else if(t<.38){['#2fb09a','#ff6a5c','#ffd977'].forEach((c,j)=>R(g,c,X+j*4,y+18,3,5+j%2*2));R(g,P.dark,X-1,y+17,14,1)}
      else if(t<.5){R(g,'#1f8a5c',X,y+15,11,2);R(g,'#2fb07a',X+2,y+13,2,2);R(g,'#ff4f9a',X+7,y+13,2,2)}
    }
  }
  R(g,P.dark,x+w-3,top+4,1,G-top-4);R(g,P.trim,x+w-4,top+4,1,G-top-4);
  if(shop){const y=G-shop;
    R(g,P.dark,x,y,w,shop);R(g,P.warm[seed%3],x+3,y+9,w-6,shop-9);R(g,P.warm[(seed+2)%3],x+3,y+9,w-6,6);
    const food=seed%3;for(let i=6;i<w-9;i+=7)if(food===0){R(g,P.dark,x+i+1,y+11,1,2);R(g,'#a3401c',x+i,y+13,4,6);R(g,'#d8702c',x+i,y+13,1,5)}else if(food===1){R(g,'#8a4a24',x+i,y+17,6,3);R(g,'#fff3d0',x+i+1,y+15,4,2)}else R(g,['#2fb09a','#d9232e','#7a3f8f'][i%3],x+i,y+13,4,7);
    R(g,'#6b2a24',x+2,y+24,w-4,12);R(g,'#a3401c',x+2,y+24,w-4,2);for(let i=6;i<w-6;i+=8)R(g,'#8a3a2a',x+i,y+28,5,5);
    for(let i=0;i<w;i++){R(g,(i>>2)%2?'#fff0d0':'#d9232e',x+i,y,1,8+(i%8<4&&i%4!==0?1:0))}R(g,P.dark,x,y,w,1);
  }
}
/* ---------- hero scene ---------- */
const cv=$('street'),ctx=cv.getContext('2d');
let W,H,G,px,bg,fg,cx0,cy0,rad,lamps=[],drops=[],folk=[],cars=[],steam=[];
function sky(g,w,h){const c=P.sky.map(rgb),im=g.createImageData(w,h);for(let y=0;y<h;y++){const v=y/h*(c.length-1),i=min(c.length-2,floor(v)),f=v-i;for(let x=0;x<w;x++){const q=c[f>bay(x,y)?i+1:i],k=(y*w+x)*4;im.data[k]=q[0];im.data[k+1]=q[1];im.data[k+2]=q[2];im.data[k+3]=255}}g.putImageData(im,0,0)}
function towers(g,r,col,lo,hi,wmin,wmax,p){
  for(let x=-6;x<W;){const w=floor(wmin+r()*(wmax-wmin)),edge=abs((x+w/2)/W-.5)*2,h=floor((lo+(hi-lo)*(edge*.75+r()*.35))*G),y=G-h,c=col[floor(r()*col.length)];
    R(g,c,x,y,w,h);const k=r();
    if(k<.3)roof(g,x+(w>>1),y-7,w+2,7);else if(k<.6){R(g,c,x+(w>>1),y-12,1,12);R(g,'#d9232e',x+(w>>1),y-13,1,2)}else R(g,c,x+3,y-4,max(3,w-9),4);
    for(let a=y+5;a<G-8;a+=5)for(let b=x+3;b<x+w-3;b+=4)if(r()<p*P.litP){g.fillStyle=P.lit[floor(r()*4)];g.fillRect(b,a,2,2)}
    x+=w+floor(r()*5)-1}
}
function build(){
  const c=cv.clientWidth,h=cv.clientHeight;if(!c||!h)return;
  px=c<600?2:c<1700?3:4;W=Math.ceil(c/px);H=Math.ceil(h/px);G=floor(H*.8);cv.width=W;cv.height=H;ctx.imageSmoothingEnabled=false;
  cx0=W>>1;const fw=floor(clamp(W*.2,24,130)),iw=floor(fw*.62);
  const topY=px===2?74:36,bot=G-64;rad=min(W*.36,(bot-topY)/2.42);cy0=round(px===2?min(bot-rad*1.2,H*.44):(topY+bot)/2);
  let g;[bg,g]=mk(W,H);signs.length=0;lamps=[];steam=[];
  sky(g,W,G);const r=rng(88);
  if(theme==='night')for(let i=0;i<W/5;i++)R(g,'#8f7fd0',r()*W,r()*G*.4,1,1);
  else{R(g,'#fff3d0',cx0+W*.16,G*.2,1,1);for(let i=0;i<7;i++){const X=r()*W,Y=r()*G*.35,w=20+r()*40;R(g,'#dcebc8',X,Y,w,2);R(g,'#dcebc8',X+5,Y-2,w*.6,2)}}
  towers(g,r,P.far,.22,.62,14,30,.75);
  if(theme==='night')glow(g,cx0,G,round(W*.4),round(G*.3),'#ff4f7a',.5);
  towers(g,r,P.mid,.1,.42,16,34,.9);
  const big=W>300;
  house(g,fw,floor(G*(big?.46:.6)),iw,G,5);house(g,W-fw-iw,floor(G*(big?.4:.56)),iw,G,10);
  house(g,-2,-6,fw+2,G,4);house(g,W-fw,-6,fw+2,G,7);
  const S=(t,x,y,c,k)=>sign(g,signs,t,round(x),round(y),c,k);
  if(big){
    S('茶室',fw+2,G*.13,'#2fe0c0',P.dark);S('包子',fw+2,G*.33,'#ffc23d','#b01c2c');S('藥房',fw+iw-14,G*.5,'#ff4f9a',P.dark);
    S('酒樓',W-fw-22,G*.17,'#ff4f9a',P.dark);S('當鋪',W-fw-iw-6,G*.46,'#ffc23d','#b01c2c');S('火鍋',W-fw-22,G*.53,'#ff7a2c',P.dark);
    if(fw>70){S('龍鳳',fw*.34,G*.6,'#ffc23d','#b01c2c');S('點心',W-fw*.56,G*.36,'#2fe0c0',P.dark)}
  }else{S("茶室",fw+1,G*.14,"#2fe0c0",P.dark);if(px>2)S("包子",fw-4,G-124,"#ffc23d","#b01c2c");S("酒樓",W-fw-20,G*.12,"#ff4f9a",P.dark);if(px>2)S("火鍋",W-fw-16,G-124,"#ff7a2c",P.dark)}
  const gw=round(min(168,W-2*(fw+iw)+(big?10:60)));
  let q0;[fg,q0]=mk(W,H);gate(q0,cx0,G,max(120,gw));
  // lantern strings
  const str=(x0,y0,x1,y1,sag,n)=>{for(let i=0;i<=80;i++){const t=i/80;R(g,P.dark,x0+(x1-x0)*t,y0+(y1-y0)*t+sag*4*t*(1-t),max(1,(x1-x0)/80+1),1)}for(let i=1;i<=n;i++){const t=i/(n+1);lamps.push({x:round(x0+(x1-x0)*t)-5,y:round(y0+(y1-y0)*t+sag*4*t*(1-t))+1,p:i*1.3+x0})}};
  str(fw,8,W-fw,8,min(16,(cy0-rad)*.2),big?7:4);
  const gt=G-46,ge=round(max(120,gw)*.47);if(big){str(fw+iw,G*.62,cx0-ge,gt,9,2);str(W-fw-iw,G*.62,cx0+ge,gt,9,2)}
  for(let i=0;i<4;i++)steam.push({x:[fw*.4,fw+iw*.5,W-fw-iw*.4,W-fw*.5][i],y:G-14,p:i*.27});
  R(g,P.road,0,G,W,H-G);
  const q=rng(5);drops=Array.from({length:P.rain?floor(W*H/1100):0},()=>({x:q()*W,y:q()*H,v:140+q()*90}));
  folk=Array.from({length:big?9:5},(_,i)=>({x:q()*W,v:(q()<.5?-1:1)*(5+q()*7),c:['#d9232e','#2fe0c0','#ffc23d','#ff4f9a'][i%4],y:floor(q()*4)}));
  cars=Array.from({length:big?6:3},(_,i)=>({x:q()*W,y:floor(G*(.16+.075*i)),v:(i%2?-1:1)*(16+q()*18),c:P.car[i%2]}));
  geom();frame();
  const b=$('ring'),s=rad*px;b.style.width=s*2.5+'px';b.style.height=s*2.4+'px';b.style.top=cy0*px+"px";
}
/* ---------- ring: same twisted band as the original, rasterised onto a pixel buffer ---------- */
let mode=2,angle=0,RW=0,RH=0,rt,ru,rd,rk,halo,rim;
function geom(){
  const S=rad,w=RW=round(S*2.8),h=RH=round(S*2.8),n=w*h,V=angle*PI/180,C=cos(V),Z=sin(V);
  rt=new Float32Array(n);ru=new Float32Array(n);rk=new Uint8Array(n);rd=new Float32Array(n).fill(-1e9);
  const N=round(S*11),M=max(24,round(S*.75));
  for(let i=0;i<N;i++){
    const t=i/N*TAU,x=cos(t),y=sin(t),d=.5*(t-1.12)+PI/2-.48*cos(t)-.098*sin(2*t)+.22*sin(t)-.265*sin(t)**3,p=Math.exp(12*(cos(t-1.19)-1));
    const bw=.2*(1-.158*x-.058*cos(2*t+.4)-.16*p),bh=.071*(1-.94*p),z=.264*sin(2*t)+.042*x,c=cos(d),s=sin(d);
    let a=abs(((t-1.19+PI)%TAU+TAU)%TAU-PI);const f=1-(1-ss((a-.05)/.42))*C**3;if(f<.02)continue;
    for(let j=0;j<=M;j++){const u=j/M*2-1;
      if(f<.97&&hash(floor((u+1)*7),t>1.19?3:9)>f*1.5)continue;
      for(const e of[-1,1]){const v=e*sqrt(max(0,1-u*u)),k=f**.5,A=(c*u*bw+-s*v*bh)*k,B=(s*u*bw+c*v*bh)*k;
        const X=(1+A)*x,Y=(1+A)*y,Q=z+B,sx=round(w/2+S*X),sy=round(h/2+S*(C*Y-Z*Q)),dep=Y*Z+Q*C;
        if(sx<0||sy<0||sx>=w||sy>=h)continue;const q=sy*w+sx;if(dep>rd[q]){rd[q]=dep;rt[q]=t;ru[q]=u;rk[q]=1}}
    }
  }
  // distance to the ring, for the dithered halo
  const D=new Float32Array(n).fill(99),r=11;for(let i=0;i<n;i++)if(rk[i])D[i]=0;
  for(let y=1;y<h;y++)for(let x=1;x<w-1;x++){const i=y*w+x;D[i]=min(D[i],D[i-1]+1,D[i-w]+1,D[i-w-1]+1.4,D[i-w+1]+1.4)}
  for(let y=h-2;y>=0;y--)for(let x=w-2;x>0;x--){const i=y*w+x;D[i]=min(D[i],D[i+1]+1,D[i+w]+1,D[i+w+1]+1.4,D[i+w-1]+1.4)}
  halo=[];rim=[];for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=D[y*w+x];if(v>0&&v<r&&bay(x,y)<(1-v/r)**1.6*.75)halo.push(x,y);if(v>0&&v<1.2)rim.push(x,y)}
}
const DIG=[[7,5,5,5,7],[2,6,2,2,7]];
function drawRing(T){
  const ox=round(cx0-RW/2),oy=round(cy0-RH/2+(still.matches?0:round(sin(T*.7)*1.4))),ramp=P.ring;
  ctx.fillStyle=P.halo;for(let i=0;i<halo.length;i+=2)ctx.fillRect(ox+halo[i],oy+halo[i+1],1,1);
  const level=i=>{const t=rt[i],u=ru[i],k=floor((u+1)*8),sheen=max(0,cos(t*2-T*1.1+k*.13))**10,wob=sin(t*3+k*2.1+T*.8)*.7;return clamp(1.7+hash(k,1)*1.7+(1-abs(u))*1+rd[i]*1.3+wob*.6+sheen*2,0,5.4)};
  if(mode===1){
    ctx.fillStyle=P.rim;for(let i=0;i<rim.length;i+=2)if(hash(rim[i],rim[i+1])<.8)ctx.fillRect(ox+rim[i],oy+rim[i+1],1,1);
    const lay=[[],[],[],[],[],[]];
    for(let y=0;y<RH;y++)for(let x=0;x<RW;x++){const i=y*RW+x;if(!rk[i])continue;const l=level(i);lay[min(5,floor(l+bay(x,y)-.5)+0<0?0:min(5,floor(l+bay(x,y)-.5)))].push(x,y)}
    lay.forEach((a,l)=>{ctx.fillStyle=ramp[l];for(let i=0;i<a.length;i+=2)ctx.fillRect(ox+a[i],oy+a[i+1],1,1)});
    for(let i=0;i<70;i++){ // drifting digits
      const life=(hash(i,3)+T*(.05+hash(i,4)*.06))%1,t=hash(i,5)*TAU+T*.12,q=.12+life*.42,s=hash(i,6)<.2?-1:1,V=angle*PI/180;
      const x=cos(t)*(1+s*q),y=(sin(t)*(1+s*q))*cos(V)-(.264*sin(2*t)+(hash(i,7)-.5)*.5)*sin(V);
      if(life>.85&&i%2)continue;digit(ox+RW/2+x*rad,oy+RH/2+y*rad,hash(i,floor(T*1.5+i))>.5?1:0,life>.6?ramp[2]:i%5===0?P.rim:ramp[4]);
    }
  }else{
    for(let y=3;y<RH;y+=6)for(let x=2;x<RW;x+=4){const i=y*RW+x;if(!rk[i])continue;
      const k=floor((ru[i]+1)*3),cell=floor(rt[i]*rad/4-T*(3+hash(k,8)*3)),l=level(i);
      digit(ox+x-1,oy+y-2,hash(cell,k)>.5?1:0,ramp[clamp(round(l+.9),2,5)]);}
  }
}
function digit(x,y,b,c){ctx.fillStyle=c;x=round(x);y=round(y);DIG[b].forEach((m,j)=>{for(let i=0;i<3;i++)if(m&(4>>i))ctx.fillRect(x+i,y+j,1,1)})}
/* ---------- frame ---------- */
function person(f,T){const x=round(f.x),y=G+3+f.y,s=floor(T*4+f.y)%2,d=theme==='night'?'#0a0716':'#35162a';
  R(ctx,d,x-1,y-9,4,6);R(ctx,d,x,y-11,2,2);R(ctx,d,x-1+s,y-3,1,3);R(ctx,d,x+2-s,y-3,1,3);
  if(P.rain||f.y%2){R(ctx,d,x+3,y-15,1,8);R(ctx,f.c,x-3,y-15,12,2);R(ctx,f.c,x-1,y-17,8,2);R(ctx,f.c,x+2,y-18,2,1);R(ctx,'#fff3d0',x,y-17,2,1)}}
let T=0;
function frame(){
  if(!bg)return;ctx.drawImage(bg,0,0,W,G,0,0,W,G);
  for(const s of signs){const off=s.bad&&!still.matches&&hash(floor(T*9),s.x)<.16;ctx.drawImage(off?s.off:s.on,s.x,s.y)}
  for(const c of cars){const x=round(c.x),d=c.v>0?1:-1;for(let i=1;i<12;i++)if(bay(x-d*i,c.y)<1-i/12)R(ctx,c.c,x-d*(i+4),c.y+1,1,1);R(ctx,P.dark,x-4,c.y,9,3);R(ctx,P.dark,x-2,c.y-2,5,2);R(ctx,c.c,x-1,c.y-1,3,1);R(ctx,'#fff3d0',x+d*4,c.y+1,1,1)}
  drawRing(T);ctx.drawImage(fg,0,0);
  for(const l of lamps){const s=still.matches?0:round(sin(T*1.4+l.p)*.8);lantern(ctx,l.x+s,l.y)}
  for(const s of steam)for(let i=0;i<5;i++){const a=(T*.22+s.p+i*.2)%1,x=round(s.x+sin(a*6+i)*4),y=round(s.y-a*46),r=2+round(a*5);ctx.fillStyle='#e9d8e6';for(let v=-r;v<=r;v++)for(let u=-r;u<=r;u++)if(u*u+v*v<=r*r&&bay(x+u,y+v)<(1-a)*.42)ctx.fillRect(x+u,y+v,1,1)}
  // wet street: mirror the scene row by row
  const n=H-G;for(let i=0;i<n;i++){const o=round(sin(i*.9+T*2.2)*(1+i/18));ctx.drawImage(cv,0,max(0,G-2-floor(i*1.9)),W,1,o,G+i,W,1)}
  const c=rgb(P.road).join();ctx.fillStyle=`rgba(${c},${1-P.refl})`;ctx.fillRect(0,G,W,n);
  for(let i=0;i<6;i++){ctx.fillStyle=`rgba(${c},.22)`;ctx.fillRect(0,G+floor(n*(.35+i*.11)),W,n)}
  R(ctx,P.trim,0,G,W,1);
  for(const f of folk)person(f,T);
  if(P.rain){ctx.fillStyle=P.rain;ctx.globalAlpha=.55;for(const d of drops){ctx.fillRect(floor(d.x),floor(d.y),1,4)}ctx.globalAlpha=1;
    for(let i=0;i<W/14;i++){const k=floor(T*7+i*.37),x=floor(hash(i,k)*W),y=G+4+floor(hash(k,i)*(n-6));R(ctx,P.rain,x-1,y,1,1);R(ctx,P.rain,x+1,y,1,1);R(ctx,P.rain,x,y-1,1,1)}}
}
let last=0,seen=true;
function tick(now){
  requestAnimationFrame(tick);if(still.matches||!seen||document.hidden||now-last<50)return;
  const d=min(.1,(now-last)/1000);last=now;T+=d;
  for(const p of drops){p.y+=p.v*d;p.x-=p.v*d*.12;if(p.y>G+(p.v%1)*(H-G)){p.y=-5;p.x=(p.x+W*1.3*(p.v%.37+.4))%W}if(p.x<0)p.x+=W}
  for(const f of folk){f.x+=f.v*d;if(f.x>W+12)f.x=-12;if(f.x<-12)f.x=W+12}
  for(const c of cars){c.x+=c.v*d;if(c.x>W+20)c.x=-20;if(c.x<-20)c.x=W+20}
  frame();
}
/* ---------- alley walls, lantern bullet, market strip ---------- */
const WORDS=['茶','點心','夜市','藥房','冰','龍鳳','金行','酒樓','福','火鍋','飯店','粥','包子','冰'],NEON=['#2fe0c0','#ffc23d','#ff4f9a','#ff7a2c'];
function walls(){
  const h=$('wl').parentNode.clientHeight,side=(root.clientWidth-$('essay').offsetWidth)/2-12,p=3;
  for(const[id,s]of[['wl',0],['wr',1]]){const c=$(id);if(side<70){c.style.display='none';continue}c.style.display='';
    const w=Math.ceil(side/p),hh=Math.ceil(h/p);c.width=w;c.height=hh;c.style.width=w*p+'px';c.style.height=hh*p+'px';const g=c.getContext('2d');
    const bw=min(w-6,130);R(g,P.road,0,0,w,hh);let y=0,i=0;
    while(y<hh){const k=min(hh,y+190+(hash(i,s)*70|0));const wd=max(20,bw-(i%2?10:0));house(g,s?w-wd:0,y,wd,k,i*3+s*2+1,{});
      if(w>40){const t=WORDS[(i*2+s*7)%WORDS.length],X=s?w-wd-(w-wd>22?10:2):min(w-21,wd-10);sign(g,0,t,X,y+34,NEON[(i+s)%4],P.dark);
        sign(g,0,WORDS[(i*2+s*7+1)%WORDS.length],s?w-26:6,y+100,NEON[(i+s+2)%4],'#b01c2c')}
      y=k;i++}
    for(let a=26,j=0;a<hh-20;a+=64,j++)lantern(g,s?max(0,w-bw-14+(j%2)*5):min(w-12,bw+2-(j%2)*5),a);
  }
}
function bullet(){const[c,g]=mk(13,16);lantern(g,1,1);root.style.setProperty('--lantern',`url(${c.toDataURL()})`)}
function market(){const c=$('market'),p=root.clientWidth<600?2:3,w=c.width=Math.ceil(c.clientWidth/p),h=c.height=70,g=c.getContext('2d');c.style.height=70*p+'px';
  R(g,P.road,0,0,w,h);for(let x=0,i=0;x<w;i++){const k=54+floor(hash(i,2)*40);house(g,x,20+(i%3)*4,k,60,i+2,{});roof(g,x+(k>>1),12+(i%3)*4,k-6,9);x+=k}
  for(let x=4,i=0;x<w;x+=23,i++){R(g,P.dark,x-6,5+(i%2),24,1);lantern(g,x,6+(i%2))}
  R(g,P.trim,0,60,w,1);R(g,theme==='night'?'#0d0a1c':'#35162a',0,61,w,9);
  for(let x=0;x<w;x+=1)for(let y=62;y<70;y++)if(bay(x,y)<(70-y)/24&&hash(x>>2,y)<.6)R(g,P.warm[x%3],x,y,1,1)}
/* ---------- controls ---------- */
function setTheme(t){theme=t;P=PAL[t];root.dataset.theme=t;$('theme').setAttribute('aria-checked',t==='night');document.querySelector('meta[name=theme-color]').content=P.road;build();walls();market()}
function setMode(m){mode=m;$('r1').setAttribute('aria-pressed',m===1);$('r2').setAttribute('aria-pressed',m===2);frame()}
$('theme').onclick=()=>{const t=theme==='night'?'day':'night';setTheme(t);try{localStorage.setItem('zenso-theme',t+':'+sunNow())}catch(e){}};
$('r1').onclick=()=>setMode(1);$('r2').onclick=()=>setMode(2);
const turn=a=>{angle=clamp(a,0,90);geom();if(still.matches||!seen)frame()};
let drag=null,moved=false,anim=0;const rb=$('ring');
rb.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button)return;cancelAnimationFrame(anim);drag={x:e.clientX,a:angle};moved=false;rb.setPointerCapture(e.pointerId)});
rb.addEventListener('pointermove',e=>{if(!drag)return;const d=e.clientX-drag.x;if(abs(d)<4&&!moved)return;moved=true;turn(drag.a+d/rb.clientWidth*190)});
for(const k of['pointerup','lostpointercapture','pointercancel'])rb.addEventListener(k,()=>drag=null);
rb.addEventListener('click',e=>{if(moved&&e.detail){moved=false;return}cancelAnimationFrame(anim);const a=angle,b=a>55?0:90,s=performance.now(),d=still.matches?0:1100*abs(b-a)/90;
  const go=n=>{const v=d?clamp((n-s)/d,0,1):1;turn(a+(b-a)*(.5-.5*cos(PI*v)));if(v<1)anim=requestAnimationFrame(go)};anim=requestAnimationFrame(go)});
rb.addEventListener('keydown',e=>{const s={ArrowLeft:-5,ArrowRight:5}[e.key];if(s){e.preventDefault();cancelAnimationFrame(anim);turn(angle+s)}});
let ct;$('copy').onclick=async()=>{let m='Email copied';try{await navigator.clipboard.writeText('hello@zenso.com')}catch(e){m='hello@zenso.com'}$('copied').textContent=m;clearTimeout(ct);ct=setTimeout(()=>$('copied').textContent='',2400)};
const fmt=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Singapore',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:true}),clock=()=>$('clock').textContent=fmt.format(new Date());
clock();setInterval(clock,1000);setInterval(()=>{const t=pickTheme();if(t!==theme)setTheme(t)},30000);
const bar=()=>{const e=$('essay').getBoundingClientRect(),v=clamp(-e.top/max(1,e.height-innerHeight),0,1);$('bar').style.width=round(v*root.clientWidth/12)*12+'px'};
addEventListener('scroll',bar,{passive:true});
new IntersectionObserver(([e])=>seen=e.isIntersecting).observe(cv);
still.addEventListener('change',()=>frame());
const start=()=>{bullet();setTheme(root.dataset.theme);setMode(2);
  let t;const ro=new ResizeObserver(()=>{clearTimeout(t);t=setTimeout(()=>{build();walls();market();bar()},120)});ro.observe(cv);ro.observe($('essay'));requestAnimationFrame(tick)};
document.fonts.load('16px Signs','牛車水').then(start,start);
}
