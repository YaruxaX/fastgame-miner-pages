(function(root){
'use strict';
// The game and the preview both render this bank. The random stream is private
// to each sound so audio and playback order cannot affect the match outcome.
const RATE=44100, tau=2*Math.PI, samples=t=>Math.round(t*RATE);
const actions=['select','accept','tick','whistle','step0','step1','step2','kick','goal','save','post','wide','win'];
const cache=new Map();
function randomStream(tag) {
 let v=0x64556a38;
 for(const c of tag) v=Math.imul(v^c.charCodeAt(0),16777619);
 return ()=>{v^=v<<13;v^=v>>>17;v^=v<<5;return (v>>>0)/2147483648-1}
}
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
// Bandpass biquad with a centre gain of 1. Independent noise for every emitter.
function band(hz,q){
 const w=tau*hz/RATE, alpha=Math.sin(w)/(2*q);
 const g=alpha/(1+alpha),b=2*Math.cos(w)/(1+alpha),a=(alpha-1)/(1+alpha);
 let x=0,xx=0,y=0,yy=0;
 return v=>{const out=g*(v-xx)+b*y+a*yy;xx=x;x=v;yy=y;y=out;return out}
}
function fit(buf,max) {
 let peak=1e-6;
 for(let i=0;i<buf.length;i++)peak=Math.max(peak,Math.abs(buf[i]));
 const k=max/peak;
 for(let i=0;i<buf.length;i++)buf[i]*=k;
 return buf
}
function crowd(cheer) {
 const name=cheer?'terrace':'stand';
 if(cache.has(name))return cache.get(name);
 const rand=randomStream(name),buf=new Float32Array(samples(cheer?4.25:5.47)),fade=samples(.35);
 const body=band(cheer?358:270,2.1),vowel=band(cheer?750:508,3.4),high=band(cheer?1350:1080,4.8),breath=band(2410,1.55);
 // Slowly moving formant weights approximate many voices heard at a distance.
 for(let i=0;i<buf.length+fade;i++){
  const t=i/RATE;
  let s=body(rand())*1.2+vowel(rand())*(.91+.22*Math.sin(t*7.6));
  s+=high(rand())*(cheer?.63:.29)+breath(rand())*(cheer?.083:.068);
  s*=.9+.08*Math.sin(6*t)+.1*Math.sin(10.7*t+.86);
  if(i<fade)buf[i]=s*smooth(i/fade);
  else if(i>=buf.length)buf[i-buf.length]+=s*(1-smooth((i-buf.length)/fade));
  else buf[i]=s;
 }
 fit(buf,cheer?.42:.062);cache.set(name,buf);return buf
}
function sample(name) {
 if(cache.has(name))return cache.get(name);
 const durations={select:.13,accept:.37,tick:.14,whistle:1.73,step0:.24,step1:.25,step2:.26,kick:.65,goal:3.13,save:2.66,post:2.45,wide:2.17,win:1.05};
 const duration=durations[name];
 if(!duration)return null;
 const out=new Float32Array(samples(duration)),rand=randomStream(name);
 function tone(offset,f1,f2,len,volume,attack=.003,decay=5.7,waver=0){
  const n=samples(offset),last=Math.min(samples(len),out.length-n);
  let phase=0;
  for(let i=0;i<last;i++){
   const t=i/RATE,u=t/len;
   const hz=f2+(f1-f2)*Math.exp(-u*6.7)+waver*Math.sin(t*101);
   phase+=tau*hz/RATE;
   out[n+i]+=Math.sin(phase)*volume*smooth(t/attack)*Math.exp(-u*decay)*smooth((len-t)/.013);
  }
 }
 function air(offset,hz,q,len,volume,attack=.002,decay=6.1){
  const f=band(hz,q),n=samples(offset),last=Math.min(samples(len),out.length-n);
  for(let i=0;i<last;i++){
   const t=i/RATE;
   out[n+i]+=volume*f(rand())*smooth(t/attack)*Math.exp(-decay*t/len)*smooth((len-t)/.014)
  }
 }
 function echoes(){
  for(let i=out.length-1;i>=0;i--)out[i]+=(i>=2761?.108*out[i-2761]:0)+(i>=5070?.076*out[i-5070]:0)+(i>=7253?.04*out[i-7253]:0)
 }
 function roar(offset,points){
  const bed=crowd(true),base=samples(offset);
  for(let n=1;n<points.length;n++){
   const a=samples(points[n-1][0]),b=samples(points[n][0]);
   for(let i=a;i<b&&i<out.length;i++){
    const m=smooth((i-a)/(b-a));
    out[i]+=bed[(base+i)%bed.length]*(points[n-1][1]*(1-m)+points[n][1]*m)
   }
  }
 }
 function note(at,hz,d,amp){
  tone(at,hz,hz,d,amp,.005,5);
  tone(at,hz*2.002,hz*2.002,d*.65,amp*.32,.003);
  tone(at,hz*3.01,hz*3,d*.33,amp*.12,.002);
 }
 switch(name){
  case 'select':
   tone(0,760,555,.088,.12);air(0,1600,1.7,.043,.21); break;
  case 'accept':
   note(0,659.255,.19,.144);note(.084,987.767,.251,.16);break;
  case 'tick':
   tone(0,1295,970,.083,.132,.001);tone(0,410,286,.083,.072);air(0,3190,1.5,.035,.219);break;
  case 'whistle':
   // Two chambers, a short opening chirp and a small pea trill.
   for(let i=0;i<samples(.363);i++){
    const t=i/RATE,env=smooth(t/.019)*smooth((.363-t)/.135)*(.78+.22*Math.sin(149*t));
    const p=t+.0017*Math.exp(-t*56)-.00048*smooth((t-.24)/.123);
    out[i]=env*(.066*Math.sin(tau*2070*p+.52*Math.sin(108*t))+.051*Math.sin(tau*2272*p+.61*Math.sin(144*t))+.018*Math.sin(tau*4138*p));
   }
   air(0,2230,2.8,.38,.136,.021,1.6);echoes();
   roar(.22,[[0,0],[.26,.058],[.69,.145],[1.08,.249],[1.296,.092],[1.49,.048],[1.73,0]]);break;
  case 'step0':case 'step1':case 'step2':{
   const j=+name[4];
   const f=[119,142,127][j];
   tone(.002,f*1.36,f*.61,.15,.18);air(.001,308,.79,.143,.86);air(.004,1690,.94,.084,.37);
   air(.019+j*.002,3600,1.2,.096,.15);air(.054,694,.9,.104,.242);
   if(j===2)air(.047,2560,1.32,.122,.36,.009);
   echoes();fit(out,[.23,.305,.389][j]);break;
  }
  case 'kick':
   // Leather attack, resonant body, a smaller second slap and a passing rush.
   tone(.0008,224,73,.242,.74,.0025,6.7);tone(.0014,381,171,.153,.325,.0015);
   air(.0004,2850,.9,.068,1.24,.0008);air(.002,685,1.2,.146,2.54,.001);
   air(.013,4680,1.6,.074,.54,.001);air(.025,1600,.82,.152,.54);
   air(.045,2860,1,.26,.238,.075,2.7);air(.10,1120,.96,.341,.45,.107,2.21);air(.22,580,1.5,.24,.29,.055,2.76);
   echoes();fit(out,.848);break;
  case 'goal':
   air(0,2460,.94,.24,1.34);air(.046,1385,1.16,.273,.72,.009);air(.125,3020,1.2,.226,.33);
   for(let j=0;j<11;j++)air(.032+j*.011+rand()*.004,3450,1.2,.024,.208,.001);
   tone(.003,156,78,.204,.32);tone(.403,142,82,.116,.122);
   tone(.53,1550,1610,.58,.015,.104,1.7,21);tone(1.08,1290,1340,.66,.01,.133,1.7,17);
   echoes();fit(out,.57);
   roar(1.45,[[0,0],[.08,.36],[.277,1.12],[.71,.84],[1.12,.95],[1.6,.59],[2.42,.23],[3.12,0]]);break;
  case 'save':
   air(.001,1940,.79,.096,1.65);air(.008,508,.6,.157,1.8);
   tone(.003,186,81,.153,.429);air(.041,2300,1.4,.186,.30);
   tone(.4,116,68,.29,.207);air(.401,365,.83,.312,.8);air(.44,1800,1.25,.4,.26,.018);
   tone(.39,1460,1530,.59,.012,.096,1.4,19);echoes();fit(out,.64);
   roar(2.21,[[0,0],[.12,.27],[.32,.92],[.85,.65],[1.48,.4],[2.65,0]]);break;
  case 'post':
   tone(0,159,76,.161,.443);air(.001,2030,.83,.108,1.31);air(.004,540,.71,.177,.94);
   for(const [hz,amp,len] of [[440,.19,.454],[726,.21,.81],[1083,.098,.561],[1857,.082,.44],[2755,.041,.28]])tone(.001,hz*1.025,hz,len,amp,.0013);
   echoes();fit(out,.71);
   roar(.63,[[0,0],[.254,.83],[.61,.64],[1.24,.32],[2.44,0]]);break;
  case 'wide':
   air(0,1700,1,.349,.38,.047);air(.035,630,.87,.383,.67,.058);
   tone(.61,1060,922,.53,.011,.053,2.2,24);echoes();fit(out,.237);
   roar(3.41,[[0,0],[.209,.65],[.37,.7],[.87,.37],[2.16,0]]);break;
  case 'win':
   [523.25,659.25,783.99,1046.5].forEach((hz,i)=>note(.079*i,hz,i===3?.734:.407,.174));
   note(.233,392,.68,.093);echoes();break;
 }
 cache.set(name,out);return out
}
// Transparent below the knee. Only coincident impacts approach the ceiling.
function limit(v){const a=Math.abs(v);return a<=.76?v:Math.sign(v)*(.76+.18*Math.tanh((a-.76)/.18))}
let ac,master,bus,on=false,step=0,loop,lastUI=-1;
const sounds=new Map();
function getBuffer(key){
 if(sounds.has(key))return sounds.get(key);
 const data=key==='stand'?crowd(false):sample(key);
 if(!data)return null;
 const b=ac.createBuffer(1,data.length,RATE);b.getChannelData(0).set(data);
 sounds.set(key,b);return b
}
function enable(value){
 on=!!value;
 if(!ac||!master)return;
 const param=master.gain,now=ac.currentTime;
 param.cancelScheduledValues(now);
 param.setTargetAtTime(on?.93:0,now,on?.015:.006)
}
function start(enabled){
 try{
  if(!enabled){enable(false);return}
  if(!ac){
   ac=new (root.AudioContext||root.webkitAudioContext)();
   master=ac.createGain();master.gain.value=0;master.connect(ac.destination);
   on=false;
   const curve=new Float32Array(4097);
   for(let k=0;k<curve.length;k++)curve[k]=limit(k/2048-1);
   bus=ac.createWaveShaper();bus.curve=curve;bus.connect(master);
   loop=ac.createBufferSource();loop.loop=true;loop.buffer=getBuffer('stand');loop.connect(bus);loop.start();
  }
  if(ac.state==='suspended'||ac.state==='interrupted')ac.resume().catch(()=>{});
  if(!on)enable(true);
 }catch{}
}
function fx(name){
 if(name==='whistle')step=0;
 if(name==='step')name='step'+Math.min(2,step++);
 if(!ac||!on||!master)return;
 try{
  if(name==='select'){
   if(ac.currentTime-lastUI<.046)return;
   lastUI=ac.currentTime
  }
  const buffer=getBuffer(name);if(!buffer)return;
  const src=ac.createBufferSource();src.buffer=buffer;src.connect(bus||master);
  src.onended=()=>src.disconnect();src.start()
 }catch{}
}
root.Sfx={start,enable,fx};
if(typeof module!=='undefined'&&module.exports)module.exports={RATE,crowd,sample,limit};
else {
 const todo=['stand','terrace',...actions];
 function warm(){
  if(!todo.length)return;
  const id=todo.shift();
  if(id==='stand'||id==='terrace')crowd(id==='terrace');else sample(id);
  if(todo.length)root.setTimeout(warm,45)
 }
 if(typeof root.setTimeout==='function')root.setTimeout(warm,45)
}
})(globalThis);
