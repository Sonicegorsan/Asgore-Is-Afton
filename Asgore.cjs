const {spawn,execFileSync}=require('node:child_process'),{once}=require('events');
process.chdir(__dirname);
const root='Assets/Faces/';
const decode=(f,fmt='rgb24',filter='null')=>execFileSync('ffmpeg',['-loglevel','error','-i',f,'-frames:v','1','-vf',filter,'-f','rawvideo','-pix_fmt',fmt,'pipe:1']);
const sprites=['Assets/Faces/Original.png',...['00','01','02','03','04','05','06'].map(n=>root+'Hollow-'+n+'.png')].map(f=>{
const im=decode(f);return Float32Array.from({length:47*66},(_,i)=>im[i*3]>128?1:0)});
// Restore the unlit side from the right half of the supplied close-up.
// Keep that horn, crown and outer ear. Draw two jaw positions on the native grid.
const hook=decode('Assets/Faces/Red-Hook.png','rgb24','scale=49:49:flags=area,crop=47:49:1:0');
function crowned(final){
 const dst=new Float32Array(47*66);
 const line=(y,a,b=a)=>{for(let d=a;d<=b;d++)dst[y*47+23+d]=dst[y*47+23-d]=1};
 for(let y=0;y<49;y++)for(let d=0;d<=23;d++){
   const k=3*(47*y+23+d);
   if(hook[k]<=118||hook[k+1]>95)continue;
   if(y<=17&&d>=6)line(y,d+(final?0:1));
   if(y<=16&&d<6)line(y+(final?0:2),d);
   if(y>=18&&d>=11&&y<38)line(y+(final?0:2),d+1)
 }
 // Tip of the hook and small backward-facing barb on either side.
 line(5,final?12:13);
 if(final){line(10,21);line(11,20,21);line(12,20,21);line(13,21);line(14,21,22);line(15,22)}
 const rise=final?0:2;
 line(17+rise,4,5);line(18+rise,0,6);line(19+rise,0,7);
 line(20+rise,0,2);line(20+rise,6,8);
 for(let y=21+rise;y<26+rise;y++)line(y,0,1);
 line(25+rise,0,4);line(26+rise,0,6);
 // Tighten each socket at the bridge and give it an angular lower corner.
 line(21+rise,2);line(24+rise,2);line(25+rise,5);
 if(final)line(22,7);
 line(27+rise,0,1);line(27+rise,3,5);
 line(28+rise,0,4);line(29+rise,0,2);line(30+rise,0,1);
 // Flare the cheeks outward into a broad, angular opening.
 const jaw=final?[8,9,9,10,10,10,11,11,11,11,11,11,11,11,10,10,10,9,9,8,8,7,7,6,5,4,3,2]
                :[8,8,9,9,9,9,9,9,9,9,9,8,8,8,8,8,7,7,7,7,6,6,5,4,3,2];
 jaw.forEach((d,i)=>line(21+rise+i,d-+(i<4||i>=jaw.length-5),d));
 line(48,0,2);
 // Rejoin the cheek fringe to the tips instead of cutting it off at the mirror seam.
 for(let i=0;i<8;i++)line(38+i+rise,[14,13,12,11,10,10,10,10][i],[15,15,15,14,14,13,12,11][i]);
 line(38+rise,12);line(39+rise,11);line(40+rise,10);
 if(final){
   line(17,13);line(16,3);line(14,5);line(13,5);line(12,5);line(11,5);line(9,4,5);line(8,5);
 }else{line(18,11);line(19,12);line(15,5);line(15,6)}
 return dst
}
sprites.push(crowned(false),crowned(true));
// The timeline inserts three held frames at firstBurn. All cue numbers below use the original effect clock.
const W=640,H=360,N=W*H,F=30,cut=7.936,inserted=3,firstBurn=236;
// The two masks share their registration and nostrils. Only the jaw differs below row 33.
const reaction=decode('Assets/Faces/Mouth-Round.png','gray').map(y=>+(y>=128));
const jaw=decode('Assets/Faces/Mouth-Alert.png','gray').map(y=>+(y>=128));
for(let y=34;y<=40;y++)reaction.set(jaw.subarray(y*47+15,y*47+32),y*47+15);
const [fall,tilt,mirage,drop]=[
 ...['1-Fall','2-Tilt','3-Mirage'].map(i=>root+''+i+'.png'),
 'Assets/Faces/Fall.png'].map(f=>{
 const raw=decode(f);return Float32Array.from({length:47*66},(_,i)=>+(raw[3*i]>100))
});
// Keep the asymmetrical chin. Shorten just the straight middle of the jaw
// to register the 58-row grin between the white head and the crown.
const grin=mirage.slice();
for(let y=35;y<=48;y++){
 const row=35+Math.round((y-35)*22/13);
 grin.set(mirage.subarray(row*47,(row+1)*47),y*47)
}
grin.fill(0,49*47);
sprites.splice(8,0,grin);
// --opening covers the glitch and growth. --fire, --charge and --cry isolate later sections.
// All action cues below are in source frames. Output adds the three-frame hold at 236.

const media='Assets/Audio/';
const clip=process.argv.length>2 && !process.argv.includes('--full');
// Flame motion and activation share the same frame clock.
const ready=435,flamesEnd=ready+F,readySoundFrames=38;
const lookStart=ready+readySoundFrames+9,lookEnd=lookStart+24;
const retreat=lookEnd+12,retreatEnd=retreat+7;
const waitingSoul={x:478,y:309};
// First changed position on frame 30 after the portrait lands.
const move=retreatEnd+F-1,arrival=move+11,turn=arrival+10,charge=turn;
// Use all 97 frames of Echo-Charge. The release lands on impact.
const flash=charge+65,fire=flash+29,impactFrame=fire+3;
const turnEnd=flash-6;
// Keep the last two VHS cuts on frames 150 and 174 relative to 73.
const cry=impactFrame+1,cryEnd=cry+120;
const coalFrame=cryEnd+5,dustStart=coalFrame+30;
// Key exposures of the breakup, measured against the 60 Hz death scene.
const breaks=[0,3,7,10,12,15,18,21,24,28,31,34,37,40,43,46,49,52,55];
const floodStart=dustStart+breaks.at(-1),floodEnd=floodStart+23;
const totalFrames=floodEnd+13,length=totalFrames+inserted;
const ranges={ending:[turn-12,totalFrames],transformation:[225,retreat],opening:[225,417],fire:[345,retreat],charge:[retreat,fire],cry:[fire,totalFrames]};
const section=Object.keys(ranges).find(k=>process.argv.includes('--'+k));
const [start,end]=section?ranges[section]:[clip?ranges.fire[0]:0,totalFrames];
const moviePath=require('node:path').resolve(process.env.MOVIE_DIR||'.','Asgore'+(clip?'-'+(section||'Preview'):'')+'.mp4');
// Align both sides of the shortened drill directly to the 44.1 kHz source.
// Corresponding sample numbers were measured by waveform correlation.
const burningSource='Assets/Sources/William Afton Burning in Hell.mp4';
const attack=75028,cutOut=96743,cutIn=195746,glitchStart=firstBurn+inserted;
// Keep the short audio edit intact. Quantize only the picture cue to the 30 Hz grid.
const crySeconds=glitchStart/F+(146773+61740-cutIn+cutOut-attack)/44100;
const distortionStart=Math.round((crySeconds-.080)*F);
const audioCues=[
 ['Criminal-7936',0,glitchStart],['Burning',glitchStart,293],
 ['Justice-Flash',ready+inserted,readySoundFrames],['Echo-Charge',charge+inserted,impactFrame-charge],['Justice-Flash',flash+inserted,readySoundFrames],
 ['Echo-Blast',impactFrame+inserted,totalFrames-impactFrame],['Echo-Cry',cry+inserted,cryEnd-cry]
];
const sin=Math.sin,abs=Math.abs,exp=Math.exp,floor=Math.floor,clamp=x=>Math.max(0,Math.min(x,1)),mix=(a,b,t)=>a+(b-a)*t;
const ease=(a,b,t)=>{const v=clamp((t-a)/(b-a));return v*v*(3-2*v)};
let seed=48;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const noise=Float32Array.from({length:65536},()=>rand()-.5);
function field(x,y){
const a=floor(x),b=floor(y),i=a&255,j=b&255,k=(a+1)&255,l=(b+1)&255;
let u=x-a,v=y-b;u*=u*(3-2*u);v*=v*(3-2*v);
return mix(mix(noise[256*j+i],noise[256*j+k],u),mix(noise[256*l+i],noise[256*l+k],u),v)}
const sparks=Array.from({length:450},(_,i)=>({x:rand()*680-20,phase:rand(),spd:0.45+rand()*.7,wind:rand()*50,z:i<185?2:1}));
const flame=['..#...#..','..##.#...','.#####.#.','.#######.','####.####','###...###','###...###','.###.###.','..#####..'];
// Measure the outer strips from Criminal. No pixels from the reference portrait.
const tape=start>=firstBurn?[]:execFileSync('ffmpeg',['-v','error','-i','Assets/Sources/Criminal.mp4','-filter_complex','[0:v]split=2[l][r];[l]crop=164:480:64:0[p];[r]crop=164:480:492:0[q];[p][q]hstack,scale=192:120','-frames:v','236','-pix_fmt','rgb24','-f','rawvideo','pipe:1'],{maxBuffer:20000000});
const mean=new Float32Array(192*120*3);
for(let k=0;k<tape.length;k++)mean[k%mean.length]+=tape[k]/236;


// Aligned 32px cells form rectangular patches. Repeated cells sample the last three frames.
const cues=[
 [0,1,1],[2,2,.94],[3,3,.49],[4,0,0],
 [6,4,.73],[8,5,.91],[9,6,.34],[10,0,0],
 [14,7,1],[15,8,.76],[17,9,.55],[18,0,0],
 [20,10,.38],[21,0,0],[24,11,.63],[25,12,1],
 [27,13,.72],[28,0,0],[31,14,.53],[32,15,.43],[34,0,0],[36,16,.21],[37,0,0]
];
let bare=false,history;
const buffers=[[],[],[],[],[]];
function blocks(src,f){
 if(f>=37){history.length=0;return src}
 const [,id,strength]=cues.findLast(a=>a[0]<=f);
 let state=(id*27139+81)>>>0;
 const rng=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
 const pick=a=>a[floor(rng()*a.length)];
 const dst=Buffer.from(src);
 // Reuse the displaced cells. Tint replaces part of their colour, never their detail.
 const ink=f<4&&id ? Math.exp(-f/5.2)*strength:0;
 function stamp(x,y,w,h,dx,dy,delay,quant){
   const alpha=ink*(.38+.42*((x/16+y/8+id*3)%7)/6);
   const img=history.at(-delay)||src;
   if(!delay||!history.length)return apply(src);
   return apply(img);
   function apply(img){
    for(let yy=Math.max(0,y);yy<Math.min(H,y+h);yy++){
     const sy=(yy-yy%quant+dy+H)%H;
     for(let xx=Math.max(0,x);xx<Math.min(W,x+w);xx++){
      const sx=(xx-xx%quant+dx+W)%W;
      const k=3*(yy*W+xx),a=3*(sy*W+sx);
      dst[k]=mix(img[a],255,alpha);
      dst[k+1]=mix(img[a+1],8,alpha);
      dst[k+2]=mix(img[a+2],23,alpha);
     }
    }
   }
 }
 if(id){
  for(let j=0;j<Math.round(11*strength);j++){
   const x=32*floor(rng()*19),y=32*floor(rng()*11);
   let w=pick([64,96,96,128,160]),h=pick([48,64,96,96,128]);
   const dx=pick([-112,-80,-48,-32,48,64,96]),dy=pick([-64,-32,-16,0,0,32,48]);
   stamp(x,y,w,h,dx,dy,pick([0,0,1,2,3]),pick([1,1,2,4]));
  }
  // Keep one dominant break on the portrait, and move one cluster on the lower arc.
  const s=id%2?1:-1,xx=pick([224,256,288,320]);
  stamp(xx,pick([48,80,96,128]),strength>.65?128:80,pick([64,80,96]),s*pick([48,64,80]),pick([-48,-16,0,32]),pick([0,0,1,2]),1);
  if(strength>.55)stamp(pick([64,128,224,320,416]),pick([224,256,288]),128,96,-64*s,32*s,1,2);
  for(let j=0;j<strength*9;j++){
   let x=16*floor(rng()*24+8),y=16*floor(rng()*18+1);
   stamp(x,y,pick([16,32,48]),pick([16,32,48]),pick([-48,-16,32,48]),pick([-32,-16,16,32]),pick([0,1,2]),pick([2,4,4,8]));
  }
 }
 if(id&&f>=6)redBands(dst,src,f,id);
 if(id){eyeCuts(dst,f);extraCuts(dst,f)}
 history.push(src);if(history.length>3)history.shift();
 return dst;
}
// The strong version breaks the flash into offset strips, including a red
// imprint of the original image. One opening pulse and a smaller vocal accent.
function redBands(dst,src,f,id){
 const power=f<10?Math.exp(-f/4.7):f>=24&&f<29?.46*Math.exp(-(f-24)/3):0;
 if(!power)return;
 const strips=[
  [0,16,288,32,.45],[208,48,432,32,.62],[96,80,384,8,.89],
  [0,96,384,56,.77],[384,112,176,40,.29],[272,152,368,16,.88],
  [64,168,192,48,.38],[256,192,320,32,.58],[0,224,208,8,.83],
  [112,240,512,48,.43],[0,288,400,24,.55],[432,312,208,32,.76]
 ];
 for(const [left,y,w,h,gain] of strips){
  const dx=((id*7+y/8)%5-2)*16;
  const shift=dx<0?-22:26;
  for(let v=y;v<y+h;v++)for(let u=Math.max(0,left+dx);u<Math.min(W,left+dx+w);u++){
   const k=3*(v*W+u),p=3*(v*W+((u+shift+W)%W));
   const ghost=src[p+1]/255;
   const a=power*gain;
   dst[k]=Math.min(255,mix(dst[k],255,a)+power*ghost*96);
   dst[k+1]=mix(dst[k+1],5+36*ghost,a);
   dst[k+2]=mix(dst[k+2],17+23*ghost,a);
  }
 }
}
// Sample fragments from the project's offline sheets. The untouched frame goes
// into glitch history so these inserts cannot repeat in later displaced cells.
const eyeFrames=new Map();
function eyeSource(key){
 if(eyeFrames.has(key))return eyeFrames.get(key);
 const data=require('node:fs').readFileSync('Assets/Glitch/'+key+'.jpg');
 const rgb=execFileSync('ffmpeg',['-v','error','-i','pipe:0','-vf','scale=480:360','-pix_fmt','rgb24','-f','rawvideo','-'],{input:data});
 eyeFrames.set(key,rgb);
 return rgb
}
function extraCuts(dst,f){
 const early=f===6||f===7,late=f===32||f===33;
 if(!early&&!late)return;
 const src=eyeSource(early?'ghost-014':'tape-245');
 const echo=f===7||f===33;
 // Hide the first pair inside the red scanline and register the last eye
 // to the flame already occupying the displaced socket (337,141).
 function strip(cx,cy,sx,sy,scale,w,h,amount){
  for(let v=-h;v<h;v++)for(let u=-w;u<w;u++){
   const tx=sx+Math.round(u/scale),ty=sy+Math.round(v/scale);
   const k=3*((cy+v)*W+cx+u),p=3*(ty*480+tx);
   const glow=clamp((src[p+1]-18)/184);
   const edge=ease(0,8,w-abs(u))*ease(0,4,h-abs(v));
   const a=amount*edge*(echo?.73:1);
   const ink=[Math.min(255,src[p]*.91+glow*52+14),6+src[p+1]*(early?.61:.74),9+glow*67];
   for(let i=0;i<3;i++)dst[k+i]=mix(dst[k+i],ink[i],a)
  }
 }
 if(early){
   strip(echo?290:294,124,278,133,.68,64,19,.82);
   strip(echo?322:319,178,287,247,.56,35,20,.78);
 }else{
   strip(echo?338:337,141,305,181,.58,17,17,.89);
   strip(375,117,169,161,.43,24,25,.35)
 }
}
function eyeCuts(dst,f){
 const multi=f===14||f===15,front=f===25||f===26;
 if(!multi&&!front)return;
 const src=eyeSource(multi?'red-181':'red-597');
 const second=f===15||f===26;
 const [cx,cy,sx,sy,scale]=multi?[252,150,352,92,1.65]:[320,137,269,137,.89];
 const bands=multi?[[-39,-22,-38,49,5],[-22,7,-55,56,0],[7,25,-55,39,0],[25,39,-35,36,-6]]
                  :[[-26,-13,-60,82,-9],[-13,10,-81,71,0],[10,20,-61,77,3],[20,25,-24,52,8]];
 for(const [top,bottom,left,right,slip] of bands){
  for(let v=top;v<bottom;v++)for(let u=left;u<right;u++){
   const x=cx+u+slip+(second?-6:0),y=cy+v+(second?2:0);
   const tx=Math.round(sx+u/scale),ty=Math.round(sy+v/scale);
   const p=3*(ty*480+tx),k=3*(y*W+x);
   const glint=clamp((src[p+1]-26)/(multi?64:88));
   const edge=mix(.35,1,ease(0,12,Math.min(u-left,right-u)));
   const opacity=(.84+(multi?.08:0))*(second?.78:1)*edge;
   const luma=clamp(src[p]/145);
   const red=Math.min(255,10+src[p]*1.14+88*glint);
   const ink=[red,4+src[p+1]*.54+87*glint,8+src[p+2]*.40+59*glint];
   const a=Math.min(1,opacity*(.9+.1*luma)+.32*glint);
   for(let i=0;i<3;i++)dst[k+i]=mix(dst[k+i],ink[i],a)
  }
 }
}
const lost=(63133+8612)/44100;
// Source frames. A one-frame cut replaces the last dissolve at its midpoint.
const changes=[[distortionStart-1-inserted,distortionStart+6-inserted],[273,279],[288,294],
 [302,308],[315,321],[335,342],[349,355],[361,366],[380,386],[409,409]];
// Leave space between the chin and the lowest hollow soul at maximum growth.
const scales=[4,4.5,4.5,5,5,5,5.5,5.5,5.5,5.5,5.5];
const tops=[17,23,23,30,30,30,37,37,37,37,37];
const growEnd=413+inserted;
function poseWeight([a,b],n){return a===b?Number(n>=a):ease(a,b,n)}
if(changes.length+1!==sprites.length||scales.length!==sprites.length)throw Error('Unregistered expression');
function growthShake(outputFrame){
 if(outputFrame<glitchStart||outputFrame>growEnd)return [0,0];
 // Snap back on the next frame rather than holding a smooth offset.
 const f=(outputFrame-glitchStart)%39;
 return growthKicks[f]||[0,0]
}
const growthKicks={
 0:[3,-1],1:[-1,1],2:[1,0],8:[0,-2],9:[1,1],10:[0,1],
 16:[-2,-1],17:[1,0],18:[-1,0],23:[1,2],24:[0,-1],
 30:[-3,0],31:[1,-1],32:[-1,0],33:[-1,0]
};
// Impulse, recoil, damped aftershocks. Translation only, never a lens zoom.
function kick(src,n){
 const shifts=[[16,-10],[-11,6],[6,7],[-4,-5],[3,2],[0,-2],[0,0],[-7,3],[4,-2],[-2,1]];
 return translate(src,...(shifts[n-firstBurn]||[0,0]))
}
function translate(src,dx,dy){
 if(!dx&&!dy)return src;
 const dst=Buffer.allocUnsafe(src.length);
 for(let y=0;y<H;y++){
   let a=Math.min(H-1,Math.max(0,y-dy))*W*3,b=y*W*3;
   const first=Math.max(0,-dx),last=Math.min(W,W-dx);
   src.copy(dst,b+3*(first+dx),a+3*first,a+3*last);
   if(dx>0)dst.fill(src.subarray(a,a+3),b,b+dx*3);
   if(dx<0)dst.fill(src.subarray(a+3*W-3,a+3*W),b+3*(W+dx),b+3*W)
 }
 return dst
}
function stampFace(sprite,size,top,opacity,rows=49,target=face){
 if(opacity<=0)return;
 const edge=x=>Math.round(W/2+(x-23.5)*size);
 for(let y=0;y<rows;y++)for(let x=0;x<47;x++){
   if(!sprite[y*47+x])continue;
   const a=edge(x),b=edge(x+1);
   for(let j=Math.round(top+y*size);j<Math.min(H,Math.round(top+(y+1)*size));j++){
     for(let i=j*W+a;i<j*W+b;i++)target[i]+=opacity
   }
 }
}
// Each mask comes from the existing project PNG at its native cell size.
// n = frame in full edit. Damping begins after the last heart fades in.
const order=[0,4,2,3,1], settleStart=123, crackInterval=25, splitAge=25, hold=35;
const souls=[
 ['Cyan',162,309,26,4.23,.3],
 ['Orange',220,269,41,4.77,1.9],
 ['Blue',286,245,56,3.924,.85],
 ['Purple',354,245,83,4.59,2.75],
 ['Green',420,269,98,4.176,1.05],
 ['Yellow',478,309,113,4.86,2.6]
].map(([name,cx,cy,start,period,p],j)=>{
 const src=decode('Assets/Souls/'+name+'.png','rgba','crop=108:96:906:492,scale=9:8:flags=neighbor');
 const rgb=Array.from(src.subarray(4,7)),l=rgb[0]*.26+rgb[1]*.59+rgb[2]*.15;
 const color=rgb.map((v,i)=>[10,10,8][i]+.516*mix(l,v,.65));
 const pixels=[];
 for(let y=0;y<8;y++)for(let x=0;x<9;x++){
  if(src[(y*9+x)*4+3]<128)continue;
  const side=x<[4,4,5,4,4,5,4,4][y]?-1:1;
  const part=(side>0?3:0)+(y<2?0:y<4?1:2);
  pixels.push({x:x-4,y:y-3.5,part,side})
 }
 const crack=order.includes(j)?firstBurn+32+order.indexOf(j)*crackInterval:Infinity;
 return {j,name,cx,cy,start,period,p,color,rgb,pixels,crack};
});
// Separate the same cells into two cracked halves and six rotating pixel fragments.
const trajectories=[[-72,-253,-8],[-159,-156,7],[-122,-46,10],[63,-228,11],[170,-122,-9],[102,-53,-7]];
const pieces=souls[0].pixels.reduce((a,c)=>{a[c.part].push(c);return a},Array.from({length:6},()=>[])).map((cells,i)=>{
 const mx=cells.reduce((s,c)=>s+c.x,0)/cells.length,my=cells.reduce((s,c)=>s+c.y,0)/cells.length;
 return {mx,my,cells,motion:trajectories[i]}
});
function cell(out,x,y,d,color){
 for(let yy=Math.max(0,y);yy<Math.min(H,y+d);yy++){
  for(let xx=Math.max(0,x);xx<Math.min(W,x+d);xx++){
   const k=3*(yy*W+xx);out[k]=color[0];out[k+1]=color[1];out[k+2]=color[2]
  }
 }
}
function coal(out,stamp,x,y,d){
 // A thin ember edge keeps the charred fragments readable over dark features.
 for(const [u,v] of stamp)cell(out,x+u*d-1,y+v*d-1,d+2,[104,30,13]);
 blit(out,stamp,x,y,d,[5,3,4])
}
function soulsLayer(out,n,yellow){
 const draws=[];
 for(const soul of souls){if((soul.name==='Yellow')!==yellow)continue;
  const {cx,cy,period,p,start,pixels,crack,rgb,color}=soul;
  if(n<start)continue;
  
  const age=n-start;
  if(n<firstBurn){
    // Travel back to the original pixel centre with zero velocity and no abrupt stop.
    const amp=1.46*ease(0,16,age)*(1-ease(settleStart+soul.j*4,151+soul.j*8,n));
    const dy=-amp*sin(age/F*2*Math.PI/period+p),dy0=floor(dy),w=dy-dy0;
    // Accumulate coverage across the two possible rows. Never blur the interior cells.
    const coverage=new Float32Array(33*36);
    for(const v of pixels){
      let x0=(v.x+4)*4,y0=(v.y+3.5)*4;
      for(let y=y0;y<y0+4;y++)for(let x=x0;x<x0+4;x++){
        coverage[y*36+x]+=1-w;coverage[y*36+x+36]+=w
      }
    }
    for(let i=0;i<coverage.length;i++)if(coverage[i]){
      let k=3*((cy-16+dy0+floor(i/36))*W+cx-18+i%36);
      const a=coverage[i]*ease(0,10,age);
      for(let c=0;c<3;c++)out[k+c]=mix(out[k+c],color[c],a)
    }
    continue
  }
  const bob=0;
  const life=n-crack, y0=cy+bob;
  if(life<hold){
   // Keep the 9x8 source mask on both sides of the crack.
   const open=life<splitAge?0:life===splitAge?1:3;
   for(const v of pixels){
    // A jagged leading ember and a trailing carbon front. One mask per native cell.
    const height=3.5-v.y;
    const jag=1.1*sin(v.x*17.73+soul.j*3.56)+.53*sin(v.y*3.3+v.x*4.21);
    const dt=life*(29/splitAge)-2.26*height-jag;
    const fire=ease(-1,2.25,dt),ash=ease(7.2,11.3,dt);
    const hot=clamp(1-abs(dt-2.65)/4.9);
    const orange=[255,62+111*hot+10*jag,5+21*hot];
    const ink=color.map((c,k)=>mix(mix(c,orange[k],fire),[5,3,4][k],ash));
    draws.push([cx+v.x*4-2+v.side*open,y0+v.y*4-2,4,ink,1]);
   }
  }else{
   const t=(life-hold)/F;
   if(t>1.45)continue;
   for(const [index,{mx,my,motion:[vx,vy,spin]}] of pieces.entries()){
    const x1=cx+4*mx+Math.sign(vx)*4+vx*t;
    const y1=y0+4*my+vy*t+342*t*t;
    const chip=fragments[(index+Math.round(spin*t*4/Math.PI))&3];
    const r=t<.46?2:1;
    coal(out,chip.stamp,Math.round(x1-chip.cx*r),Math.round(y1-chip.cy*r),r);
   }
  }
 }
 // A one-pixel edge keeps the foreground legible over hot patches.
 if(n>=firstBurn)for(const [x,y,d,c] of draws)cell(out,x-1,y-1,d+2,c[0]<10?[104,30,13]:[18,6,12]);
 for(const [x,y,d,c,a] of draws)cell(out,x,y,d,a===1?c:c.map((v,k)=>mix(n<firstBurn?9:out[3*(y*W+x)+k],v,a)));
}
const ignite=new Float32Array(160*90),embers=new Float32Array(N),shadow=new Float32Array(N),frame=Buffer.alloc(N*3);
const face=new Float32Array(N);
function inferno(n){
const raw=(n+inserted)/F-cut;
const fade=ease(changes[0][0],changes[0][0]+3,n)*(1-ease(changes[0][1],changes[0][1]+4.5,n));
// Keep the opening rise independent of the texture and particle clocks.
const t=raw+lost;
const heat=ease(.02,2.05,raw),impact=exp(-raw*6);
// A travelling trailing edge, not a scene dissolve. Fuel stops at the floor.
const lift=clamp((n-393)/91);
const fuel=1-ease(378,462,n);
const stopTime=(360+inserted)/F-cut+lost;
const lastTime=(flamesEnd+inserted)/F-cut+lost;
// Independent fixed-size plates cross-dissolve. No animated scale.
face.fill(0);embers.fill(0);
const [dx,dy]=growthShake(n+inserted);
let eyeY=0;
if(!bare){
 let weight=1;shadow.fill(0);
 for(let i=0;i<sprites.length;i++){
  const next=i===changes.length?0:poseWeight(changes[i],n);
  const size=scales[i],top=tops[i]+dy;
  stampFace(sprites[i],size,top,weight-next);
  stampFace(interiors[i],size,top,weight-next,49,shadow);
  if(socketRows[i]&&weight>next)eyeY=top+size*socketRows[i];
  weight=next;
 }
 portraitNoise(n-firstBurn,shadow);
 portraitNoise(n-firstBurn,face);
}
for(let j=0;j<90;j++)for(let i=0;i<160;i++){
let x=i/160,y=j/90,sw=field(x*7,3*y+t*1.3);
let p=x*14+sw*1.8,q=y*4+t*2.7;
let a=field(p,q)*.72+.43*field(p*2.8+4,q*2.2)+.22*field(p*6,q*5)+sw*.46;
const front=1.17-.73*ease(0,1.39,raw)-.69*ease(1.08,8.7,t)*ease(0,1.39,raw);
const f=clamp(.32+(y-front)*.72+a-.43*Math.pow(2*x-1,2));
const taper=1-ease(414+10*a,463+4*a,n);
const trail=1.65-2.04*lift+.30*a+.075*sin(11*x+2*t);
ignite[j*160+i]=f*taper*(1-ease(trail-.38,trail+.18,y));
}
for(const s of sparks){
const emissionStop=stopTime+1.7*s.phase;
// Only emit a last particle if there is time for it to leave at its own speed.
const bornCycle=floor(Math.min(emissionStop*s.spd*.58,lastTime*s.spd*.58-.93)+s.phase);
const position=t*s.spd*.58+s.phase;
const p=position-Math.min(floor(position),bornCycle);
if(p>=1)continue;
const x=Math.round(s.x+s.wind*sin(6*p+s.phase*30)),y=Math.round(369-p*413);
if(y<0||x<0||x>=W||y>=H)continue;
const a=(1-ease(.34,.94,p)*ease(390,452,n))*(.42+.58*(1-p))*ease(0,.42,raw)*ease(-.2,.2,y/H-1.03+ease(0,1.3,raw));
if(a<.015)continue;
if(s.z===1){embers.fill(a,y*W+x,y*W+Math.min(W,x+2));continue}
for(let j=0;j<9;j++)for(let i=0;i<9;i++){
let k=x+i*2-9,l=y+j*2-9;if(k<0||k>=W-1||l<0||l>=H-1||flame[j][i]!== '#')continue;
let u=l*W+k;embers[u]=embers[u+1]=embers[u+640]=embers[u+641]=a
}}
// A continuous rising edge broken into sprite cells. It runs through the dissolves.
const showSeal=!bare&&n>=shells[0].at;
if(showSeal)drawSeal(n);
const edge=52-56*clamp((n-350)/72);
const rim=.76*ease(350,389,n);
for(let y=0;y<H;y++){
const row=floor((y-dy-tops.at(-1))/scales.at(-1));
const offset=-dx+Math.round(fade*(1.6*sin(y*.125+t*11)+1.25*sin(y*.07+t*7)));
for(let x=0;x<W;x++){
const i=y*W+x,k=i*3,s=i+offset;
const m=bare?0:face[s]||0, fire=ignite[(y>>2)*160+(x>>2)],hot=embers[i],v=clamp(fire+hot*.81);
// The portrait stays independent of the fuel and temperature in the background.
let R=6+6*fuel+v*255,G=5+v*v*(79-38*heat)+hot*90,B=7+v**4*23+hot*70;
if(showSeal&&sealAlpha[i]){
 const a=sealAlpha[i];
 R=mix(R,seal[k],a);G=mix(G,seal[k+1],a);B=mix(B,seal[k+2],a)
}
let mask=bare?0:(shadow[s]||0)*.96;
if(!bare&&rim&&m<1&&x>125&&x<515&&y>=4&&y<H-4)
 mask=Math.max(mask,rim*Math.max(face[s-4],face[s+4],face[s-4*W],face[s+4*W]));
R=mix(R,9,mask);G=mix(G,5,mask);B=mix(B,8,mask);
if(m){
 const col=floor((x-dx-W/2)/scales.at(-1)+23.5);
 const red=ease(edge-1.3,edge+1.3,row+1.2*sin(.83*col)+.75*sin(2.17*col)+.6*sin(.42*col));
 R=mix(R,mix(234+18*fuel,255,red),m);
 G=mix(G,mix(250-21*fuel,9,red),m);
 B=mix(B,mix(231-24*fuel,13,red),m)
}
const wash=impact*50+2*rand(),bri=1;
frame[k]=Math.min(255,(R+wash)*bri);frame[k+1]=Math.min(255,(G+wash*.22)*bri);frame[k+2]=Math.min(255,(B+wash*.16)*bri);
}}
if(!bare&&n>=388)drawEyes(n,dx,Math.round(eyeY));
}
// The rings switch sockets on the same frame as the face. Only the later
// look at the soul uses fractional translation, with constant ink coverage.
const socketRows={9:24.5,10:22.5};
const eyePixels=decode('Assets/Faces/Round-Eye.png','rgba');
const ringAlpha=(x,y)=>x<0||x>=12||y<0||y>=14?0:eyePixels[4*(12*y+x)+3]/255;
function drawEyes(n,dx,cy){
 const opacity=ease(387,396,n),u=clamp((n-lookStart)/(lookEnd-lookStart));
 const distance=9*u*u*u*(10-15*u+6*u*u);
 for(const side of [-1,1]){
  const cx=W/2+dx+side*Math.round(5*scales.at(-1));
  const vx=waitingSoul.x-cx,vy=waitingSoul.y-cy;
  const scale=distance/Math.hypot(vx,vy);
  const x=cx-6+vx*scale,y=cy-7+vy*scale;
  const ax=floor(x),ay=floor(y),fx=x-ax,fy=y-ay;
  for(let j=0;j<=14;j++)for(let i=0;i<=12;i++){
   const a=mix(ringAlpha(i,j),ringAlpha(i-1,j),fx);
   const b=mix(ringAlpha(i,j-1),ringAlpha(i-1,j-1),fx);
   const alpha=opacity*mix(a,b,fy);
   if(alpha>0)dot(frame,ax+i,ay+j,white,alpha)
  }
 }
}
// Preserve slow chroma fluctuations and fine bright dropouts without moving the background.
// A short bloom immediately after the sixth heart arrives. Cache a feathered
// stencil once. The base whites already peak at 255 so lift their edges instead.
const bloom=new Float32Array(N);
for(let y=0;y<49;y++)for(let x=0;x<47;x++)if(sprites[0][y*47+x]){
 const px=226+4*x,py=17+4*y;
 for(let v=-9;v<=12;v++)for(let u=-9;u<=12;u++){
   const a=(py+v)*W+px+u,dist=Math.max(0,abs(u-1.5)-1.5)**2+Math.max(0,abs(v-1.5)-1.5)**2;
   bloom[a]=Math.max(bloom[a],exp(-dist/13))
 }
}
function grade(src,n){
const gleam=bare?0:ease(123,136,n)*(1-ease(141,165,n));
const out=Buffer.allocUnsafe(N*3),intro=n<firstBurn;
const drift=field(0,n*.083)*.022, idx=n*mean.length;
const ticks=[[18,317,253,16],[53,91,457,8],[70,328,350,23],[71,327,365,10],[96,193,72,6],[125,287,174,10],[146,47,412,23],[147,48,415,7],[173,173,529,14],[189,336,285,23],[199,209,357,18],[215,145,210,6]];
const tick=ticks.find(q=>q[0]===n);
for(let y=0;y<H;y++){
 const row=field(n*.31,y*.84)*3,band=6*field(n*.08,y*.074),v=.99+drift+.012*field(n*.08,y*.055);
 const tail=Math.abs(y-(n*3.7%455))<2;
 const inHead=y<217;
 for(let x=0;x<W;x++){
 const k=(y*W+x)*3,a=k+(x<W-1?3:0),b=k-(x>0?3:0);
 let r=src[k],g=src[k+1],c=src[k+2];
 const grain=rand()*5-2.5+row;
 if(intro){
 const l=(r*.26+g*.59+c*.15),edge=(x/320-1)**2+(y/180-1)**2;
 const u=(floor(y/3)*192+floor(x*.3))*3;
 const shadow=1.65*field(x*.045+n*.026,y*.046)+2.3*field(x*.012,y*.02+n*.03);
 const scratch=tick&&tick[1]===y&&abs(x-tick[2])<tick[3]?38+noise[k&65535]*37:0;
 const black=10-3*edge+grain+shadow+scratch+(tail?noise[(k+idx)&65535]*10:0);
 const bright=(inHead?.988:.519)*v,sat=inHead?.92:.59;
 const rr=tape[idx+u]-mean[u],gg=tape[idx+u+1]-mean[u+1],bb=tape[idx+u+2]-mean[u+2];
 r=black+bright*(mix(l,r,sat)*.87+.13*src[b])+1.5*rr;
 g=black+.55+bright*mix(l,g,sat)+1.5*gg;
 c=black-1.8+band*.62+bright*(mix(l,c,sat)*.81+.19*src[a+2])+1.45*bb;
 if(gleam&&bloom[k/3]>.005){const w=gleam*bloom[k/3];r=mix(r,255,w*.078);g=mix(g,255,w*.081);c=mix(c,255,w*.088)}
 }else{
 r=(.92*r+.08*src[b])*v+grain;g=g*.91*v+grain;c=(.92*c+.08*src[a+2])*v+grain;
 }
 out[k]=Math.max(0,Math.min(255,r));out[k+1]=Math.max(0,Math.min(255,g));out[k+2]=Math.max(0,Math.min(255,c));
 }}
return out}
function introFrame(t){
 frame.fill(0);
 const grey=bare?0:Math.round(255*clamp((t-.3)/2.4));
 for(let y=0;y<49;y++)for(let x=0;x<47;x++)if(sprites[0][47*y+x]){
  cell(frame,226+4*x,17+4*y,4,[grey,grey,grey]);
 }
}
function scene(n,clean){
 bare=clean;
 if(n<firstBurn)introFrame(n/F);
 else if(n<retreat)inferno(n);
 else stillness(n);
 return grade(frame,n)
}


// Short local displacements of the matte only, independent of the lens and scale cues.
const originalMask=new Float32Array(N);
function portraitNoise(f,face){
 const bursts=[[1,1],[12,.85],[21,1]];
 const [hit,strength]=bursts.findLast(b=>b[0]<=f)||[-50,0];
 const age=f-hit;if(age>6)return;
 const sign=hit%2?1:-1;
 const cy=96+(hit*31)%92, broken=age<=1||age===4;
 originalMask.set(face);
 for(let y=0;y<360;y++){
   const slit=broken && y>=cy&&y<cy+6+(hit%4)*4;
   const echo=age===2&&y>cy-28&&y<=cy-21;
   const off=slit?sign*Math.round(strength*(age===4?-8:14)):echo?-8*sign:0;
   const row=y+(slit?2:0);
   if(row<0||row>=H){face.fill(0,y*W,(y+1)*W);continue}
   for(let x=134;x<506;x++){
     const split=age===0&&x>=300&&x<321&&y>=cy-35&&y<cy+24;
     face[y*W+x]=originalMask[(row+(split?6:0))*W+x-off]||0;
   }
 }
}
// One broad travelling crest. The centre line sweeps the entire frame.
// Distance along the curve changes the packet spacing. Jitter is fixed per ember.
const waveDots=[];
let streamSeed=937;
const pickWave=()=>((streamSeed=Math.imul(1664525,streamSeed)+1013904223>>>0)/4294967296);
for(let k=0;k<520;k++){
 const birth=k*.0125+.06;
 const count=3+floor(pickWave()*4);
 for(let j=0;j<count;j++){
  const depth=pickWave(),scatter=j===0?1.9:1;
  waveDots.push({birth:birth+pickWave()*.013,depth,phase:pickWave()*6.283,
    lateral:(pickWave()+pickWave()+pickWave()-1.5)*46*scatter,
    lag:(pickWave()-.5)*30*scatter, speed:162+pickWave()*45, faint:depth<.32||scatter>1})
 }
}
const points=flame.flatMap((str,y)=>[...str].flatMap((ch,x)=>ch==='#'?[[x-4,y-4]]:[]));
const mini=[[0,-3],[-2,-2],[0,-2],[2,-2],[-1,-1],[0,-1],[1,-1],[-2,0],[-1,0],[1,0],[2,0],[-2,1],[-1,1],[1,1],[2,1],[-1,2],[0,2],[1,2]];
function waves(bg,n){
 if(n<firstBurn||n>=flamesEnd)return bg;
 const t=(n-firstBurn)/F;
 const dst=Buffer.from(bg);
 for(const d of waveDots){
  const age=t-d.birth;if(age<0||d.birth>4.48+1.19*d.depth)continue;
  const {depth,phase,lateral,lag,speed}=d;
  const time=t;
  const vY=age*speed-16+6*sin(phase+age*3);
  if(vY>H+65)continue;
  const q=2.68*time-.0128*vY-1.28+.13*sin(time*3.61)+.07*sin(vY*.042+time*2);
  const mid=320+305*sin(q)+14*sin(4*q+2.31*time);
  const wobble=1+.28*sin(q*3+time*4);
  const x=Math.round(mid+lateral*wobble+sin(age*6+phase)*11);
  const y=H-1-Math.round(vY+lag*wobble+sin(phase+time*4)*6); // rise from below, keep each flame upright
  const strength=(1-ease(120,410,vY)*ease(375,450,n))*(d.faint?.49:.89)*(.72+.28*depth)*(.86+.14*sin(phase+time*9));
  if(strength<.03)continue;
  for(const [i,j] of d.faint?mini:points){
    let xx=x+i,yy=y+j;if(xx<0||yy<0||xx>=W||yy>=H)continue;
    let p=yy*W+xx,k=p*3;
    const alpha=strength*(1-.85*embers[p]);
    const warm=depth*30-j*3;
    dst[k]=mix(dst[k],255,alpha);dst[k+1]=mix(dst[k+1],115+warm,alpha);dst[k+2]=mix(dst[k+2],61+warm*.66,alpha)
  }
 }
 return dst
}


const img=require("child_process").execFileSync('ffmpeg',['-loglevel','error','-i','Assets/Souls/UTY-Soul.png','-pix_fmt','rgb24','-f','rawvideo','-'],{maxBuffer:2000000});
const pix=(x,y)=>img.readUIntBE((y*627+x)*3,3);

function tile(x,y,w,h){
 const data=[];
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const p=pix(x+i,y+j);if(p===0x37b1b6||p===0x79e6ea||p===0x277477)continue;
  data.push([i,j,[p>>16,(p>>8)&255,p&255]])
 }
 return data
}
// Four consecutive rotations on the supplied sheet, registered at their centroids.
const fragments=[334,342,350,358].map(x=>{
 const stamp=tile(x,2,7,8);
 const center=axis=>.5+stamp.reduce((sum,p)=>sum+p[axis],0)/stamp.length;
 return {stamp,cx:center(0),cy:center(1)}
});

const rays=[44,108,170,234,296,358,420].map(x=>tile(x,161,61,373));
function blit(dst,stamp,x,y,d=2,tint=null,alpha=1){
 if(alpha<=0)return;
 for(const [u,v,rgb] of stamp){
   const tx=x+u*d,ty=y+v*d,ink=tint||rgb;
   if(tx>=W||ty>=H||tx+d<=0||ty+d<=0)continue;
   if(alpha===1)cell(dst,tx,ty,d,ink);
   else for(let j=0;j<d;j++)for(let i=0;i<d;i++)dot(dst,tx+i,ty+j,ink,alpha)
 }
}
// Fill between the visible contours, following the beard and jaw separately at the chin.
function interior(src){
 const dst=new Float32Array(47*66);
 for(let y=17;y<66;y++){
   let left=47,right=-1;
   const min=y<21?12:y>=44?16:0;
   for(let x=min;x<47-min;x++)if(src[y*47+x]){left=Math.min(left,x);right=x}
   if(right>=left)dst.fill(1,y*47+left,y*47+right+1)
 }
 return dst
}
const interiors=sprites.map(interior);
// The new crown sits higher, so the forehead begins above the white sprites' mask.
for(const index of [9,10]){
 const rise=index===9?2:0;
 for(let y=15+rise;y<=21;y++){
   const d=[8,9,10,12,12,13,13][y-rise-15];
   interiors[index].fill(1,y*47+23-d,y*47+24+d)
 }
}
const tau=2*Math.PI;
const even=x=>2*Math.round(x/2);
const ignitions=order.map(j=>souls[j].crack);
// Use the top-left hollow heart of the selected concept at the scene's pixel scale.
const shellRGB=decode('Assets/Souls/Souls.png','rgb24',
 'crop=80:72:510:78,scale=32:29:flags=area');
const outline=[],cavity=[],border=[];
const isInk=(x,y)=>x>=0&&x<32&&y>=0&&y<29&&shellRGB[(y*32+x)*3]>=114;
for(let y=0;y<29;y++)for(let x=0;x<32;x++){
 const pt=[x-16,y-14];
 if(isInk(x,y)){outline.push(pt);continue}
 const from=y<7&&x>=16?16:0,until=y<7&&x<16?16:32;
 let left=false,right=false;
 for(let i=from;i<until;i++)if(isInk(i,y)){if(i<x)left=true;if(i>x)right=true}
 if(left&&right)cavity.push(pt);
 else if(isInk(x+2,y)||isInk(x-2,y)||isInk(x,y+2)||isInk(x,y-2))border.push(pt)
}
const seal=Buffer.alloc(N*3),sealAlpha=new Float32Array(N);
const sealRadius=166,sealY=173;
const pointOnRing=a=>[Math.round(320+sealRadius*Math.cos(a)),Math.round(sealY+sealRadius*sin(a))];
// Clockwise from the upper left. The two sides return first, then the horns and chin.
const vertices=Array.from({length:5},(_,i)=>pointOnRing(tau*(i/5-.35)));
const shells=order.map((j,i)=>({
 at:souls[j].crack+hold,vertex:[4,2,0,1,3][i]
}));
const sealStart=changes.at(-1)[0];
// Quantize each stroke once. All five points draw a chord to the point two steps ahead.
function inkPath(fn,count){
 const path=[];
 for(let i=0;i<=count;i++){
  const [x,y]=fn(i/count),a=even(x),b=even(y);
  const last=path.at(-1);
  if(!last||last[0]!==a||last[1]!==b)path.push([a,b])
 }
 return path
}
const chords=vertices.map(([x,y],i)=>{
 const [u,v]=vertices[(i+2)%5];
 return inkPath(t=>[mix(x,u,t),mix(y,v,t)],400)
});
const arcs=vertices.map((_,i)=>inkPath(t=>pointOnRing(tau*((i+t)/5-.35)),300));
const ashBlack=[9,2,5],ruby=[248,9,11],sparkRed=[255,73,31];
function sealPixel(x,y,c,a){
 if(x<0||x>=W||y<0||y>=H)return;
 const p=y*W+x;
 sealAlpha[p]=a;seal[p*3]=c[0];seal[p*3+1]=c[1];seal[p*3+2]=c[2]
}
function blockInk(x,y,size,c,a){
 for(let i=0;i<size;i++)for(let j=0;j<size;j++)sealPixel(x+i,y+j,c,a)
}
function drawSeal(n){
 sealAlpha.fill(0);
 const flare=ease(ready-5,ready,n)*(1-ease(ready,ready+12,n));
 const rest=ease(ready,ready+23,n);
 if(n>=sealStart){
  const star=clamp((n-sealStart+1)/16),ring=clamp((n-sealStart-8)/17);
  const line=[186+61*flare-40*rest,7+flare*10,12];
  const circle=[159+70*flare-38*rest,5+flare*8,11];
  // Charcoal keyline separates the red paths from the last tongues of fire.
  for(const base of [true,false])for(const group of [chords,arcs]){
   const progress=group===chords?star:ring;
   for(const path of group){
    const length=Math.floor(path.length*progress);
    for(let i=0;i<length;i++){
     const [x,y]=path[i];
     if(base)blockInk(x-3,y-3,6,ashBlack,.64*(1-rest));
     else{
      const tip=progress<1&&length-i<=6;
      blockInk(x-1,y-1,tip?4:3,tip?sparkRed:group===chords?line:circle,1);
     }
    }
   }
  }
 }
 for(const {at,vertex} of shells){
  if(n<at)continue;
  const age=n-at,[x,y]=vertices[vertex],alpha=ease(0,10,age);
  const ignition=ease(0,6,age)*(1-ease(6,17,age));
  const ink=[235+19*ignition-22*rest,6+52*ignition+22*flare,11+20*ignition];
  for(const [u,v] of border)sealPixel(x+u,y+v,ashBlack,alpha*.8);
  for(const [u,v] of cavity)sealPixel(x+u,y+v,ashBlack,alpha);
  for(const [u,v] of outline)sealPixel(x+u,y+v,ink,alpha);
  // Embers drift up independently. No extra random calls on the fire track.
  for(let j=0;j<5;j++){
   const life=23+(vertex*7+j*3)%12;
   const tick=age-j*6;if(tick<0)continue;
   const cycle=floor(tick/life),t=tick/life-cycle;
   const phase=vertex*5.8+j*23.6+cycle*7.3;
   const xx=x+Math.round(10*sin(phase)+t*5*sin(phase+4*t));
   const yy=y-10-Math.round(t*(23+8*sin(phase*3)));
   const b=alpha*ease(0,.13,t)*(1-ease(.23,.99,t));
   if(b>.035){
    const size=j%2?3:4;
    blockInk(xx-1,yy-1,size+2,ashBlack,.65*b);
    blockInk(xx,yy,size,[225-78*t,9,10],b)
   }
  }
 }
}
function dot(out,x,y,c,a=1){
 if(x<0||x>=W||y<0||y>=H)return;
 let k=(y*W+x)*3;for(let z=0;z<3;z++)out[k+z]=Math.min(255,mix(out[k+z],c[z],a));
}


const white=[255,255,255], lemon=[255,255,0], cream=[255,255,196];
// Offsets estimated against the still heart in the Axis clip. The clip was
// 640x288, where the normal soul is about 10 pixels wide. Preserve the
// uneven intervals and the eight-frame decay when mapping it to this arc.
const hits=[[0,2,0],[11,-1,1],[12,0,2],[15,3,-2],[16,-1,2],[18,2,1],[21,3,-1],[29,1,1],[30,-3,0],[32,-1,3],[33,0,-1],[36,1,1],[37,2,0],[40,0,-1],[41,3,-2],[42,0,1],[43,-3,1],[45,2,-1],[48,-2,0],[49,-1,-3],[50,1,1],[52,-2,1],[53,0,3],[55,2,-1],[56,-2,1],[57,0,-2],[58,-2,-2],[59,1,2],[61,-1,2],[62,0,2],[63,-2,-3],[64,-2,2],[67,-1,2],[70,-2,-1]];
// Every new split raises the density, brightness and angular travel.
// The solid heart moves by at most one pixel per impulse, independently of the echoes.
const splits=ignitions.map(at=>at+splitAge);
const shocks=[];
for(const [j,at] of splits.entries()){
 const until=splits[j+1]??ready;
 const step=[10,7,5,3,2][j];
 for(let f=at,k=0;f<until;k++){
   const [,dx,dy]=hits[(k*7+3*j)%hits.length];
   const sign=(k+j)%2?1:-1;
   shocks.push({at:f,dx,dy,j,sign});
   f+=step+((k*5+j)%3)-1;
 }
}
const core=souls[5].pixels.map(({x,y})=>[x+4,y+3.5,lemon]);
const invertedCore=core.map(([x,y,c])=>[8-x,7-y,c]);
function rotatedHeart(out,x,y,angle,tint,opacity){
 const c=Math.cos(angle),s=sin(angle);
 for(let v=-13;v<13;v++)for(let u=-13;u<13;u++){
   const px=floor(((u+.5)*c+(v+.5)*s+9)/2);
   const py=floor(((v+.5)*c-(u+.5)*s+8)/2);
   if(px<0||px>=9||py<0||py>=8||!heartPixels[9*py+px])continue;
   for(let i=0;i<2;i++)for(let k=0;k<2;k++)dot(out,x+u*2+i,y+v*2+k,tint,opacity)
 }
}
const centreY=305;
const kickX=new Int8Array(totalFrames),kickY=new Int8Array(totalFrames);
for(const [i,{at,sign}] of shocks.entries()){
 if(i%7===2||i%7===5)kickY[at]=sign;
 else kickX[at]=sign;
}
// The beam follows the soul's own tremor, independent of the head.
const tremor=[[0,0],[1,0],[1,-1],[0,1],[-1,0],[0,-1],[1,0],[0,0],[-1,1],[-1,0],[0,-1],[1,1],[0,0],[-1,0],[0,1],[1,0],[0,-1]];
for(let n=charge;n<floodEnd;n++){
 const i=n-charge;
 const [dx,dy]=tremor[i%tremor.length];
 const hot=n>=flash-5&&n<impactFrame+5;
 kickX[n]=hot?dx*2:dx;
 kickY[n]=dy;
}
function lightSoul(out,n){
 const u=clamp((n-move)/(arrival-move));
 // Quick launch, with the last few pixels spread over the arrival frames.
 const slide=1-(1-u)**2.35;
 const x=waitingSoul.x-Math.round((waitingSoul.x-W/2)*slide),y=waitingSoul.y-Math.round((waitingSoul.y-centreY)*slide);
 const coreX=x+kickX[n],coreY=y+kickY[n];
 if(n<turn){
   let strength=0;
   for(const at of splits)strength+=.2*ease(0,15,n-at);
   const ink=souls[5].color.map((c,j)=>mix(c,lemon[j],strength));
   for(const {at,dx,dy,j,sign} of shocks){
     const age=n-at;if(age<0||age>=8||n>=ready)continue;
     const gain=[.30,.46,.61,.78,1][j],dist=1+gain*2.8+age*.14;
     const opacity=gain*[.92,.81,.69,.57,.44,.31,.19,.08][age];
     const angle=sign*gain*(.47+.177*age);
     rotatedHeart(out,x+even(dx*dist),y+even(dy*dist),angle,lemon,opacity)
   }
   blit(out,core,coreX-18,coreY-16,4,ink);
   const age=n-ready;
   if(age>=0&&age<21){
     const zoom=1+.067*age;
     const opacity=.84*(1-age/21);
     // A complete white heart flashes over the stationary yellow one.
     const w=Math.round(9*zoom),h=Math.round(8*zoom);
     for(let v=-h;v<h;v++)for(let u=-w;u<w;u++){
       if(!heartPixels[floor((v+h)*4/h)*9+floor((u+w)*4.5/w)])continue;
       for(let j=0;j<2;j++)for(let i=0;i<2;i++)dot(out,x+2*u+i,y+2*v+j,white,opacity)
     }
   }
   return
 }
 if(n<turnEnd){
   const phase=(n-turn)/(turnEnd-turn);
   const theta=-Math.PI*mix(phase,ease(0,1,phase),.25);
   rotatedHeart(out,coreX,coreY,theta,lemon,1);
 }else{
   const lit=n>=impactFrame||(n>=flash&&n<flash+6);
   blit(out,invertedCore,coreX-18,coreY-16,4,lit?white:lemon);
 }
 if(n>=fire)return;
 // Four round lights spiral inward, as in the Asgore and Axis charge.
 const a=n-charge,b=n-flash;
 const z=clamp(a/(flash-charge));
 const power=ease(0,1,z);
 if(b<0){
   const rad=41*(1-power);
   for(let j=0;j<4;j++){
     const t=j*tau/4-.67+1.35*z+1.65*z*z;
     const xx=x+even(rad*Math.cos(t)),yy=y+even(rad*sin(t));
     for(let v=-7;v<7;v++)for(let u=-7;u<7;u++){
       if((v+.5)**2+(u+.5)**2>43)continue;
       for(let k=0;k<2;k++)for(let l=0;l<2;l++)dot(out,xx+u*2+k,yy+v*2+l,cream,.63*z+.125*(1-z)*ease(0,4,a))
     }
   }
 }else if(b<10){
   const size=4+2*floor(b/2);
   blit(out,invertedCore,coreX-4.5*size,coreY-4*size,size,white,.84*(1-b/10))
 }
}
const heartPixels=new Uint8Array(72);
for(const [x,y] of core)heartPixels[9*y+x]=1;

// Keep the cap attached until the ash clears. Flare the top out first,
// then drive the rounded end of the same beam down over the heart.
const beamCore=rays[1].find(([u,v])=>u===30&&v===310)[2];
function ray(dst,f){
 const advance=clamp((fire+f-floodStart)/(floodEnd-floodStart));
 const flare=ease(0,1,advance);
 const j=f<3?0:1+(floor((f-3)/3)&1);
 const scale=2;
 const originX=320+kickX[fire+f];
 const bottom=centreY+kickY[fire+f]-16+even(181*advance**2);
 const base=f<3?2:f<9?[1.1,2.45,3.85,5.6,5.4,5.2][f-3]:5.15;
 for(const [u,v,c] of rays[j]){
   const y=bottom+scale*(v-372);
   if(y+scale<=0||y>=H)continue;
   const width=base+flare*(4+10*(1-y/H))+8*advance**3;
   const a=originX+Math.round((u-30.5)*width),b=originX+Math.round((u-29.5)*width);
   for(let row=Math.max(0,y);row<Math.min(H,y+scale);row++){
     let k=3*(row*W+Math.max(0,a));
     for(let col=Math.max(0,a);col<Math.min(W,b);col++){
      dst[k++]=c[0];dst[k++]=c[1];dst[k++]=c[2]
     }
   }
 }
}
// Round shared cell boundaries only after scaling, so the portrait stays
// centred and pixel-sharp while its scale passes between integer values.
const finalScale=4,headY=131,finalTop=headY-24.5*finalScale;
// Three quick, isolated flinches at charge onset, halfway and at readiness.
const flinchX=new Int8Array(totalFrames);
flinchX.set([-1,1,-1,1],charge+4);
flinchX.set([1,-1,0,1,-1],charge+35);
flinchX.set([-1,1,-1,1,0,-1],flash+1);
function pullBack(n){
 const t=1-(1-clamp((n-retreat)/(retreatEnd-retreat)))**2;
 const scale=mix(scales.at(-1),finalScale,t),top=mix(tops.at(-1),finalTop,t);
 const edge=x=>Math.round(W/2+(x-23.5)*scale)+flinchX[n];
 for(let y=0;y<49;y++){
  const end=Math.round(top+(y+1)*scale);
  for(let x=0;x<47;x++)if(reaction[y*47+x]){
   const a=edge(x),b=edge(x+1);
   for(let j=Math.round(top+y*scale);j<end;j++)face.fill(1,j*W+a,j*W+b)
  }
 }
}
function stillness(n){
 // The entire seal belongs to inferno. Cut it with the red portrait at retreat.
 face.fill(0);embers.fill(0);
 if(n<fire)pullBack(n);
 const flashLight=ease(flash-1,flash+1,n)*(1-ease(flash+1,flash+10,n));
 const reflected=ease(charge,fire,n)*(.71+.29*sin((n-charge)*.24));
 for(let i=0;i<N;i++){
  const k=3*i,v=bare?0:face[i];
  const light=flashLight*42+reflected*19*floor(i/W)/H;
  frame[k]=Math.min(255,6+228*v+light*v);
  frame[k+1]=Math.min(255,5+243*v+light*v);
  frame[k+2]=Math.min(255,7+224*v+light*v)
 }
}
// All poses register to the same horns and crown. Give each open jaw
// its own matte down to the chin, with no displacement of the scanlines.
// Sample the new face on the original grid without replacing the horns.
const newFace=decode('Assets/Faces/Agony.png','gray','scale=47:57:flags=area');
const agony=new Float32Array(47*66);
agony.set(reaction.subarray(0,47*49));
for(let y=22;y<52;y++)for(let x=14;x<=32;x++)
 agony[y*47+x]=+(newFace[y*47+x]>=105);
// Carry the negative-space streak into the next two poses. Its mirror
// begins in the other socket and breaks through in the final pose.
function streaks(base,both){
 const plate=base.slice();
 for(let y=29;y<=35;y++)for(let x=25;x<=29;x++){
  const i=y*47+x;
  if(!tilt[i]&&fall[i]){
    plate[i]=0;
    if(both||y<32)plate[y*47+46-x]=0
  }
 }
 return plate
}
// One-cell red lips keep the black tracks legible against the black mouth.
function rimmed(src,rightEnd,leftEnd){
 const dst=src.slice();
 for(const [side,stop] of [[1,rightEnd],[-1,leftEnd]]){
  for(let y=33;y<=stop;y++){
   const d=y<35?3:4;
   dst[47*y+23+side*d]=1;
   if(y===35)dst[47*y+23+side*3]=1;
   if(y===stop)dst[47*y+23+side*5]=1
  }
 }
 return dst
}
const keys=[reaction,agony,rimmed(tilt,36,0),rimmed(streaks(fall,false),38,0),
 rimmed(streaks(drop,true),40,38)];
const coverage=keys.map((sprite,index)=>{
 const fill=interior(sprite);
 if(index>=2){
  // The original beard mask only spans 15 cells. The falling jaws extend
  // outside it. Fill between the actual edges, independently of the ears.
  for(let y=44;y<66;y++){
   const edge=sprite.subarray(y*47,(y+1)*47);
   const l=edge.indexOf(1),r=edge.lastIndexOf(1);
   if(l!==-1)fill.fill(1,y*47+l,y*47+r+1)
  }
 }
 const dst=new Uint8Array(W*H);
 for(let y=0;y<66;y++)for(let x=0;x<47;x++){
   const i=y*47+x;
   if(!sprite[i]&&!fill[i])continue;
   const edge=x=>W/2+(x-23.5)*finalScale;
   const row=y=>finalTop+finalScale*y-(index>=2?Math.max(0,y-41):0);
   for(let j=row(y);j<row(y+1);j++)dst.fill(sprite[i]?2:1,j*W+edge(x),j*W+edge(x+1))
 }
 const solid=dst.slice();
 for(let i=0;i<N;i++)if(dst[i]===2)
   for(let j=-2;j<=2;j++)for(let q=-2;q<=2;q++){
     const p=i+j*W+q;if(!solid[p])solid[p]=1
   }
 // Close the one-row holes between the cheeks and the beard when backlit.
 for(let y=149;y<226;y++)for(let x=218;x<422;x++){
   const i=y*W+x;
   if(!solid[i]&&solid[i-W*3]&&solid[i+W*3])solid[i]=1
 }
 return solid
});
// Both camera and portrait react at impact. The soul keeps its own offsets.
const shotKick=[[-5,8],[4,3],[2,-4],[-4,-2],[1,3],
 [3,1],[-2,-2],[0,-1],[2,2],[-1,1],[-2,0],[1,-2],[1,0]];
const headKick=[[1,-6],[3,-8],[-2,-3],[-3,2],[2,3],[3,-2],[-1,-4],
 [-3,0],[1,2],[3,1],[-2,-3],[-2,-1],[1,2],[2,0],[-1,-1]];
function shake(f,impulse,stop,phase){
 if(f<0||f>=stop)return [0,0];
 if(f<impulse.length)return impulse[f];
 const a=1-ease(impulse.length,stop,f);
 return [Math.round(a*(1.9*sin(f*2.27+phase)+.85*sin(f*.89))),
         Math.round(a*(1.45*sin(f*1.68+phase)+.7*sin(f*2.54)))];
}
const soot=[6,3,6],scarlet=[232,8,12];
// Only the breakup uses a distance field. The held silhouette is the intact pose.
function depthMap(mask){
 const d=Uint8Array.from(mask,v=>v?255:0);
 for(let i=W;i<N-W;i++)if(d[i])d[i]=Math.min(d[i],1+d[i-1],1+d[i-W]);
 for(let i=N-W-1;i>=W;i--)if(d[i])d[i]=Math.min(d[i],1+d[i+1],1+d[i+W]);
 return d
}
function portraitShake(n){
 const f=n-impactFrame;
 if(f<headKick.length)return headKick[f]||[0,0];
 const a=mix(2.5+.55*sin(f*.34),.85,ease(cryEnd-2,coalFrame,n))*(1-ease(dustStart-3,dustStart,n));
 return [Math.round(a*(.66*sin(f*2.68)+.95*noise[341+f])),
         Math.round(a*(.57*sin(f*1.92)+noise[813+f]))]
}
// Keep the black sockets and streaks from each original agony pose.
function struck(dst,f){
 const n=fire+f;
 if(n>=dustStart){scatter(dst,n-dustStart);return}
 const [dx,dy]=portraitShake(n);
 const age=n-cry;
 // Cut to the first agony pose on the narrow red strike (22.500 s).
 const key=n<impactFrame?0:age<58?1:age<77?2:3;
 const blend=key===1?ease(42,52,age):key===3?ease(101,107,age):0;
 const dark=ease(cryEnd-5,coalFrame,n);
 const red=scarlet.map((c,j)=>mix(c,soot[j],dark));
 for(let y=16;y<284;y++){
  for(let x=208;x<432;x++){
   const at=y*W+x,a=coverage[key][at],b=coverage[key+1][at];
   if(!a&&!b)continue;
   const k=((y+dy)*W+x+dx)*3;
   const pigment=dst[k+1]>180||n>=coalFrame?red:white;
   for(let j=0;j<3;j++){
    const u=a===2?pigment[j]:a===1?soot[j]:dst[k+j];
    const v=b===2?pigment[j]:b===1?soot[j]:dst[k+j];
    dst[k+j]=mix(u,v,blend)
   }
  }
 }
}

// Hold the charred plate. Then chip away the horns, split down the middle
// and carry the two remaining masses up in successively smaller splinters.
const cinders=[];
{
 const hull=depthMap(coverage.at(-1));
 const lift=[0,0,0,0,0,2,2,4,6,10,14,20,28,40,56,95,145,211];
 const cut=[0,0,0,0,0,0,89,106,138,165,197,240,286,286,286,286,286,286];
 const rim=[0,1,2,3,4,5,6,7,9,10,12,14,16,18,21,23,25,29];
 const flecks=[];
 // All seeds are local so rendering a section gives the same motion.
 let state=3741;
 const pick=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
 const snap=v=>2*Math.round(v/2);
 for(let s=0;s<lift.length;s++){
  const pixels=[],tops=new Int16Array(W).fill(H);
  const left=new Int16Array(H).fill(W),right=new Int16Array(H);
  for(let y=16;y<284;y++)for(let x=208;x<432;x++){
   const i=y*W+x;
   if(!hull[i])continue;
   const col=floor(x/8),row=floor(y/6);
   const jag=field(col*.51,row*.53);
   if(hull[i] < (rim[s]+Math.min(s,3))*(1+.92*jag+field(x/26,y/25)))continue;
   const mid=320+snap(9*field(13,row*.42));
   const d=abs(x-mid);
   if(y<cut[s] && d<2+snap((s-6)*.42+Math.max(0,120-y)*.07))continue;
   const side=x<mid?-1:1;
   const grain=noise[830+col];
   const tear=Math.max(0,s-12);
   const split=tear*tear;
   const u=x+side*snap(Math.max(0,s-10)*1.2+split*grain*.65);
   // Narrow strips detach at different speeds, leaving a ragged trailing edge.
   const rise=snap(rim[s]*field(x/22,1)*1.6+split*(4+grain*7)+
     Math.max(0,s-10)*field(col,15)*6);
   const slab=floor((y+floor(34*grain))/32);
   const v=y-lift[s]-rise-snap(split*noise[slab*81+col]*2.6);
   if(v<0||v>=H)continue;
   pixels.push(v*W+u);
   tops[u]=Math.min(tops[u],v)
   left[v]=Math.min(left[v],u);right[v]=Math.max(right[v],u)
  }
  // Chips originate at the exposed contour, then rise on the same beat.
  const surface=[];
  for(let x=218;x<422;x+=2)if(tops[x]<H)surface.push(x);
  for(let k=0;surface.length&&k<(s<7?3:5);k++){
   const x=surface[floor(pick()*surface.length)];
   flecks.push({x,y:tops[x],birth:s,v:6+pick()*11,dx:(pick()-.5)*11,
    w:4+2*floor(3*pick()),h:4+2*floor((s<10?4:8)*pick()),life:3+floor(3*pick())})
  }
  if(s<14)for(const dir of [-1,1]){
   const y=120+snap(91*pick())-lift[s],x=dir<0?left[y]:right[y];
   if(x===0||x===W)continue;
   flecks.push({x:x-3,y,birth:s,v:5+pick()*9,dx:dir*(4+pick()*5),
    w:6+2*floor(2*pick()),h:6+2*floor(4*pick()),life:3+floor(3*pick())})
  }
  for(const p of flecks){
   const t=s-p.birth;
   if(!t||t>p.life)continue;
   const x=p.x+snap(p.dx*t),y=p.y-snap(p.v*t+2*t*t);
   const w=Math.max(2,p.w-2*floor(t/2)),h=Math.max(2,p.h-2*floor(t/2));
   for(let j=Math.max(0,y-h);j<y;j++)for(let q=x;q<x+w;q++)pixels.push(j*W+q)
  }
  cinders.push(Uint32Array.from(pixels))
 }
}
function scatter(dst,t){
 const step=Math.max(0,breaks.findLastIndex(frame=>frame<=t));
 for(const i of cinders[step]||[]){
  const k=3*i;
  dst[k]=soot[0];dst[k+1]=soot[1];dst[k+2]=soot[2]
 }
}
async function write(p,b){if(!p.write(b))await once(p,'drain')}
function render(n){
  if(n>=floodEnd)return Array(5).fill(Buffer.alloc(N*3,beamCore[0]));
  let state=seed,bg=scene(n,true);seed=state;
  const head=scene(n,false),swarm=waves(bg,n);
  if(swarm!==bg)for(let i=0;i<N*3;i+=3){
   if(bg[i]!==head[i]||bg[i+1]!==head[i+1]||bg[i+2]!==head[i+2])continue;
   head[i]=swarm[i];head[i+1]=swarm[i+1];head[i+2]=swarm[i+2]
  }
  if(n>=fire){
    const beam=Buffer.from(bg);
    ray(beam,n-fire);
    const portrait=Buffer.from(beam);struck(portrait,n-fire);
    const result=Buffer.from(portrait);
    if(n<floodStart+14)lightSoul(result,n);
    const camera=shake(n-impactFrame,shotKick,36,0);
    return [bg,beam,portrait,portrait,translate(result,...camera)]
  }
  const arc=Buffer.from(head);if(n<ignitions.at(-1)+hold+44)soulsLayer(arc,n,false);
  const gold=Buffer.from(arc);if(n<ignitions[0])soulsLayer(gold,n,true);else lightSoul(gold,n);
  const layers=[bg,swarm,head,arc,gold].map((src,i)=>{
    history=buffers[i];
    if(n>=firstBurn&&n<firstBurn+37)src=blocks(src,n-firstBurn);
    if(n>=firstBurn&&n<firstBurn+10)src=kick(src,n);
    return src
  });
  return layers
}



// Mix the same stems directly in FFmpeg without temporary files.
async function main(){
 const offset=start<firstBurn?start:start+inserted;
 const inputs=audioCues.flatMap(([name])=>['-i',name==='Burning'?burningSource:media+name+'.wav']);
 const filters=audioCues.map(([name,at,count],i)=>{
   const samples=count*1470+(name==='Burning'?attack+cutIn-cutOut:0);
   let chain='['+(i+1)+':a]aresample=44100,aformat=sample_fmts=flt:channel_layouts=stereo,atrim=end_sample='+samples+',asetpts=PTS-STARTPTS';
   if(name==='Burning'){
     // Sub-millisecond splice at matching phases. No level ramp in the attack.
     chain+=',asplit=2[lead][tail];[lead]atrim=start_sample='+attack+':end_sample='+(cutOut+16)+',asetpts=PTS-STARTPTS[pre];'+
       '[tail]atrim=start_sample='+(cutIn-16)+',asetpts=PTS-STARTPTS[post];'+
       '[pre][post]acrossfade=ns=32:c1=tri:c2=tri,volume=1dB,'+
       'afade=t=out:ss='+((ready+inserted-at)*1470)+':ns='+(12*1470)+':curve=qua';
   }
   if(name==='Justice-Flash'&&at===ready+inserted)chain+=',volume=2';
   if(name==='Echo-Charge'){
     // Ease out under the leading ray. Let a short tail overlap the blast.
     chain+=',afade=t=out:ss='+((count-4)*1470)+':ns=5880:curve=qsin,aecho=1:0.93:68:0.10'
   }
   if(name==='Echo-Blast'){
     // Stretch only the steady hiss of the existing blast under the dust.
     const tailAt=cryEnd-impactFrame-48,hold=floodStart-impactFrame-tailAt;
     const tempo=(39000-13900)/((hold+floodEnd-floodStart+4)*1470);
     chain+=',asplit=2[hit][air];[air]atrim=start_sample=13900:end_sample=39000,'+
      'asetpts=PTS-STARTPTS,apad=pad_dur=0.3,rubberband=tempo='+tempo+':transients=smooth:window=long:channels=together,'+
      'highpass=f=70,volume=0.95,afade=t=in:d=1.55,'+
      'afade=t=out:ss='+(hold*1470)+':ns='+((floodEnd-floodStart+4)*1470)+',adelay='+(tailAt*1470)+'S:all=1'+
      '[sustain];[hit][sustain]amix=inputs=2:normalize=0'
   }
   if(name==='Echo-Cry'){
     // Waveform-similarity overlap/add preserves pitch and the single attack.
     // Fade just the cry into the beam hiss within its existing four seconds.
     const fadeSamples=Math.min(samples,30*1470);
     chain+=',atempo=0.618,apad,atrim=end_sample='+samples+
      ',afade=t=out:curve=hsin:ns='+fadeSamples+':ss='+(samples-fadeSamples)
   }
   return chain+',adelay='+at*1470+'S:all=1[a'+i+']'
 });
 filters.push(audioCues.map((_,i)=>'[a'+i+']').join('')+'amix=inputs='+audioCues.length+':normalize=0,apad,atrim=start_sample='+offset*1470+':end_sample='+(end+inserted)*1470+',asetpts=PTS-STARTPTS,alimiter=limit=0.94:attack=4:release=65:level=false:latency=true[a]');
 const size=clip?'1280:720':'1920:1080';
 const vf='format=yuv444p,gblur=sigma=0.56:sigmaV=0.36:steps=2:enable=lt(n\\,'+(239-offset)+'),scale='+size+':flags=neighbor,format=yuv420p,gblur=sigma=0.77:steps=1:enable=lt(n\\,'+(retreat+inserted-offset)+')';
 const p=spawn('ffmpeg',['-v','error','-y','-f','rawvideo','-pixel_format','rgb24','-s','640x360','-r','30','-i','pipe:0',...inputs,'-filter_complex',filters.join(';'),'-map','0:v','-map','[a]','-vf',vf,...(clip&&!section?['-force_key_frames',[(retreat-start)/F,(fire-start)/F].join(',')]:[]),'-c:v','libx264','-threads','5','-crf','18','-preset',clip?'veryfast':'fast','-maxrate','19M','-bufsize','28M','-c:a','aac','-b:a','192k','-movflags','+faststart',moviePath],{stdio:['pipe','inherit','inherit']});
 const done=once(p,'close');
 const held=[];
 for(let n=start;n<end;n++){
   if(n===firstBurn)for(const h of held)await write(p.stdin,h);
   const frame=render(n)[4];
   if(n>=firstBurn-inserted&&n<firstBurn)held.push(frame);
   await write(p.stdin,frame);
   if(n%120===0)console.log('Frame',n)
 }
 p.stdin.end();
 if((await done)[0]!==0)throw Error('Encode failed');
 console.log('Done',moviePath,end+inserted-offset)
}
main().catch(e=>{console.error(e);process.exit(1)});
