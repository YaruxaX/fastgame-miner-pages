(function(root){
'use strict';
const {CONTACT,clamp}=Penalty;
const sin=Math.sin,cos=Math.cos,pi=Math.PI,mix=(a,b,p)=>a+(b-a)*p;
const smooth=t=>(t=clamp(t),t*t*(3-2*t)), ease=(t,a,b)=>smooth((t-a)/(b-a));
const arc=(t,a,b)=>sin(pi*clamp((t-a)/(b-a)));
function seg(c,x,y,X,Y,col,width){c.lineWidth=width;c.strokeStyle=col;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()}
function ellipse(c,x,y,rx,ry,col,rot=0){c.fillStyle=col;c.beginPath();c.ellipse(x,y,Math.abs(rx),Math.abs(ry),rot,0,2*pi);c.fill()}
function grad(c,x,y,X,Y,...colors){const g=c.createLinearGradient(x,y,X,Y);colors.forEach((a,i)=>g.addColorStop(i/(colors.length-1),a));return g}
function shadow(c,x,y,w,h,opacity=.36){
 c.save();c.translate(x,y);c.scale(w,h);const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba(14,32,22,'+opacity+')');g.addColorStop(1,'rgba(19,48,25,0)');ellipse(c,0,0,1,1,g);c.restore()
}
// Project the seams of a spinning truncated icosahedron onto the visible hemisphere.
const phi=(1+Math.sqrt(5))/2;
const pts=[];
for(let i of [-1,1])for(let j of [-phi,phi])pts.push([0,i,j],[i,j,0],[j,0,i]);
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
const norm=v=>v.map(x=>x/Math.hypot(...v));
const panels=pts.map(p=>{
 const near=pts.filter(q=>Math.abs(dot(p,q)-phi)<.01);
 const b=cross(p,near[0]),a=cross(b,p);
 return near.sort((x,y)=>Math.atan2(dot(x,b),dot(x,a))-Math.atan2(dot(y,b),dot(y,a))).map(q=>[norm(p.map((v,i)=>2*v+q[i])),norm(p.map((v,i)=>v+2*q[i]))])
});
function football(c,x,y,r,spin,dir){
 c.save();c.translate(x,y);c.scale(r,r);
 c.beginPath();c.arc(0,0,1,0,2*pi);c.fillStyle='#fdfefe';c.fill();c.clip();
 const a=.61+spin,b=.24+dir*spin*.83;
 const proj=([x,y,z])=>{const yy=y*cos(a)-z*sin(a),zz=y*sin(a)+z*cos(a);return [x*cos(b)+zz*sin(b),yy,zz*cos(b)-x*sin(b)]};
 const visible=p=>p[2]>.001?p:[p[0]/Math.hypot(p[0],p[1]),p[1]/Math.hypot(p[0],p[1]),0];
 c.lineWidth=.028;c.strokeStyle='#8191a3';c.lineJoin='round';
 for(const face of panels){
  const f=face.map(pair=>pair.map(proj));if(!f.some(p=>p[0][2]>0))continue;
  for(let [p,q] of f){if(p[2]>0){let [u,v]=visible(q);seg(c,p[0],p[1],u,v,'#7c8997',.029)}}
  c.beginPath();for(const [p] of f){const [u,v]=visible(p);c.lineTo(u,v)}c.closePath();c.fillStyle='#0a1832';c.fill();c.stroke()
 }
 let g=c.createRadialGradient(.33,-.52,0,.23,-.39,1.45);g.addColorStop(0,'#ffffff99');g.addColorStop(.28,'#e1f3ff18');g.addColorStop(.52,'#eef3ff00');g.addColorStop(.88,'#06154182');g.addColorStop(1,'#07263695');ellipse(c,0,0,1,1,g);c.restore()
}
// The server-free clock works in ms. Poses are stored at 60 fps until the
// recovery, then 20 fps. Screen coordinates below are relative to the goal.
const m0=620/17.65, unit=y=>620/(y+6.65), G=231;
const center=G-.168*(unit(0)-m0),spot=1.275*(unit(0)-m0);
const shiftAt=(t,s)=>s.side<0?-1.12*ease(t,3100/3,5200/3)-.72*ease(t,5600/3,3000):1.84*ease(t,38.6/30*1000,53/30*1000)-1.12*ease(t,58/30*1000,94/30*1000);
const riseAt=t=>1.62*ease(t,38.9/30*1000,1800)-.61*ease(t,62/30*1000,3500);
function geometry(H,t,s,reduce){
 const ready=reduce?0:ease(t,-2700,0)*(1-ease(t,0,950));
 const run=reduce?0:ease(t,200,1330)*(1-ease(t,1320,1860));
 const reach=reduce?0:ease(t,1290,1940)*(1-ease(t,3350,4850));
 const settle=reduce?0:ease(t,3200,4430);
 const kick=reduce?0:arc(t,CONTACT,CONTACT+235);
 const base=clamp((H-12)/534,.812,1.095);
 const zoom=mix(base,s.kind==="wide"?1.13:1.33,reach)+.031*ready+.071*run+.017*kick;
 const gx=mix(228,195-s.side*(s.kind==="wide"?11:4),reach);
 const gy=mix(Math.min(H*.655,H-179*base),H*.602,reach)-12*run-9*ready+8*settle;
 return {gx,gy,zoom,reach,H}
}
function impactTime(kind){return kind==='save'?1700:kind==='goal'?1800:1750}
function flight(t,s){
 const kind=s.kind,dir=s.side,high=s.high,save=kind==='save',goal=kind==='goal';
 const impact=impactTime(s.kind),dt=(t-impact)/1000;
 const dest=save?(high?2.69:2.52):goal?(high?3.39:3.16):kind==='wide'?4.34:3.574;
 const height=save?(high?1.69:.51):goal?(high?1.835:.47):(high?1.76:.64);
 const endY=save?9.94:goal?12.30:10.97;
 const f=clamp((t-CONTACT)/(impact-CONTACT)),q=clamp((t-CONTACT)/400);
 let X=dest*f-(high?.22:.093)*f*(1-f),Y=endY*f+.38*f*(1-f),
 Z=.11+(height-.11)*f+(high?1.12:.52)*f*(1-f);
 if(save||goal){
  const x0=high?2.69:2.52, z0=high?1.69:.51;
  if(t<=1700){
   X=q*(x0-.158+.158*q);Y=9.94*q+.39*q*(1-q);Z=mix(.11,z0,q)+(high?.797:.39)*q*(1-q)
  }else if(goal){
   const a=clamp((t-1700)/100);
   X=mix(x0,dest,a);Y=mix(9.94,endY,a);Z=mix(z0,height,a)+.045*a*(1-a);
  }
 }
 const bounce=(height,speed,age,loss=.45)=>{
  for(let i=0;i<7;i++){
   const a=(speed+Math.sqrt(speed*speed+19.62*Math.max(0,height-.11)))/9.81;
   if(age<=a)return Math.max(.11,height+speed*age-4.905*age*age);
   age-=a;height=.11;speed=(9.81*a-speed)*loss;
  }return .11
 };
 if(dt>0){
  if(save){
   X+=dt*(high?4.8:5.3);Y-=dt*4.6;Z=bounce(Z,high?2.9:2.15,dt);
  }else if(goal){
   const a=clamp(dt/.074),b=1-Math.exp(-2.16*Math.max(0,dt-.069));
   Y+=.605*sin(a*pi/2)-1.65*b;
   X+=.164*sin(a*pi/2)-2.68*b*b;
   Z=bounce(Z,-1.91,dt,.38);
  }else if(kind==='post'){
   X-=Math.min(dt,1.64)*6.45;Y-=Math.min(dt,1.64)*3.68;Z=bounce(Z,1.58,dt);
  }else{X+=4.03*dt;Y+=18.2*dt;Z=bounce(Z,.25,dt)}
 }
 const safeY=Math.max(Y,-3.2),m=unit(safeY);
 const shift=shiftAt(t,s),rise=riseAt(t);
 const x=G+dir*X*m-(.168+shift)*(m-m0),ground=(1.275+rise)*(m-m0);
 const r=m*.11*(1+.33*(1-ease(Y,0,8.9))+.15*ease(Y,0,9));
 return {x,y:ground-Math.max(Z*m,r),r,ground,dt,impact,hide:(kind==='wide'&&dt>.46)||(save&&dt>1.25),X,Y,Z}
}
function lookup(kind,t,s,reduce){
 if(t<0){const n=reduce?0:Math.round(((2400-((-t)%2400))%2400)/2400*36)%36;
  return FRAMES[(kind==='s'?'si':'ki')+'-'+n]}
 let i=clamp(Math.round(t*.06),0,299);
 if(i>=150)i=Math.min(297,3*Math.round(i/3));
 if(kind==='s')return FRAMES[(s.side<0&&i>=62?'b':'s')+(s.kind!=='goal'&&i>=104?'s':'g')+'-'+i];
 const useLow=!s.high&&i>=58&&i<=174;
 return FRAMES['k'+(useLow?'l':'h')+(s.kind==='save'?'s':'g')+'-'+i];
}
const lerpDepth=t=>mix(10.87,9.97,ease(t,1110,1700));
function actor(c,A,kind,t,s,reduce){
 const m=lookup(kind,t,s,reduce);
 const goalie=kind==='k',dir=goalie&&s.dive<0&&t>=0?-1:1;
 const [page,x,y,w,h,dx,dy,density,...ao]=m;
 c.save();
 if(goalie){
  const dz=unit(lerpDepth(t))-m0;
  const adjust=(dir<0?-5*(1-ease(t,0,360)):0)+dz*((.168+shiftAt(t,{side:1}))*dir-(.168+shiftAt(t,s)));
  c.translate((dir<0?G*2:0)+adjust,0);if(dir<0)c.scale(-1,1)
 }
 const scl=goalie?m0:unit(t<0?-2.7:mix(-2.7,1.35,ease(t,0,1980)));
 shadow(c,ao[0],ao[1],scl*.53,scl*.115,.21);
 for(let i of [3,6])shadow(c,ao[i],ao[i+1],scl*.19,scl*.051,.74*Math.exp(-9*Math.max(0,ao[i+2]-.099)));
 c.drawImage(A['p'+page],x,y,w,h,dx,dy,w/density,h/density);
 c.restore();
}
function net(c,p,s,t,reduce){
 const w=7.42*m0,h=2.495*m0,L=G-w/2,R=G+w/2,T=-h;
 const power=!reduce&&s.kind==='goal'&&p.dt>0?Math.exp(-4.55*p.dt)*sin(21*p.dt):0;
 const shake=!reduce&&s.kind==='post'&&p.dt>0?Math.exp(-8*p.dt)*sin(p.dt*76)*2.1:0;
 const tx=G+s.side*(s.high?113:103),ty=s.high?-67:-21;
 const node=(i,j)=>{
  let x=L+7+(w-14)*i/35,y=T+5+(h-9)*j/12;
  const a=power*Math.exp(-((x-tx)**2+(y-ty)**2)/1750)*clamp(Math.min(i,35-i,j,12-j)/1.72);
  return [x+16*a*s.side,y-16*a]
 };
 c.save();c.lineJoin='round';c.lineCap='round';
 c.fillStyle=grad(c,L,T,L,0,'#182255ad','#0c276982','#11325440');c.fillRect(L,T,w,h-4);
 for(let i=0;i<2;i++){
  c.beginPath();c.strokeStyle=i?'#ffffffb9':'#0f2c5e54';c.lineWidth=i?.75:1.08;
  for(let a=0;a<=35;a++){c.moveTo(L+w*a/35,T);for(let b=0;b<=12;b++)c.lineTo(...node(a,b))}
  for(let b=0;b<=12;b++){c.moveTo(L,T+(h-4)*b/12);for(let a=0;a<=35;a++)c.lineTo(...node(a,b));c.lineTo(R,T+(h-4)*b/12)}
  c.stroke();if(!i)c.translate(0,-.65)
 }
 c.restore();
 seg(c,L+5,-4,R-6,-4,'#e2efffc4',1.4);
 for(let u of [L,R]){
  seg(c,u-37,5,u,0,'#1b301552',4.2);
  seg(c,u+shake,T,u,0,grad(c,u-2.5,T,u+2.5,T,'#8093b9','#eff6ff','#fff','#d9e5f5'),5.2);
 }
 seg(c,L-2.5+shake,T,R+2.5+shake,T,grad(c,L,T-3,L,T+3,'#fff','#fffeec','#f8feff','#7492b4'),5.4)
}
function turf(c,t,s){
 const q=(t-CONTACT)/495;
 if(q<0||q>1)return;
 c.save();c.translate(center-shiftAt(t,s)*(unit(0)-m0),spot+riseAt(t)*(unit(0)-m0));c.globalAlpha=.91*(1-q)**.97;
 for(let i=0;i<24;i++){
  let x=(sin(i*89.44)+.15)*(16+42*absSin(i*11))*q,y=-(13+46*absSin(i*9))*q+68*q*q;
  if(y>1)continue;
  seg(c,x,y,x+3.6*cos(q*12+i),y-(1+i%4)*sin(i+10*q),['#cffe2b','#49911f','#8bad17','#b2df30'][i%4],1+i%2*.5);
 }
 c.restore()
}
const absSin=v=>Math.abs(sin(v));
function confetti(c,t,H){
 if(t<0)return;
 for(let i=0;i<75;i++){
  let a=i*32.111,b=i*15.07,x=(i%2?397:-7)+(i%2?-1:1)*(80+175*(.5+.5*cos(a)))*t,y=H*.57+(-395+154*sin(b))*t+223*t*t;
  c.save();c.translate(x,y);c.rotate(a+t*7);c.fillStyle=['#ffd328','#21efa4','#fff','#ff7250','#56d6ff'][i%5];c.fillRect(0,0,5*Math.cos(i+t*12),9);c.restore()
 }
}
const init={side:1,high:true,dive:1,kind:'goal'};
function drawScene(c,A,H,t,clock,shot,reduce,won){
 const s=shot||init,{zoom,gx,gy,reach}=geometry(H,t,s,reduce);
 const p=flight(t,s);
 const shock=reduce||t<CONTACT?0:Math.exp(-(t-CONTACT)*.024);
 c.save();
 c.translate(cos(t*.215)*1.5*shock,sin(t*.188)*2.6*shock);
 const span=Math.max(442,H*.817)*(1+.22*reach);
 const left=195-span/2-(gx-215)*.09,top=-.068*H-reach*H*.065;
 const edge=gy-29*zoom,src=A.stadium,sky=Math.round(src.height*.569);
 c.drawImage(src,0,0,src.width,sky,left,top,span,edge-top+.55);
 c.drawImage(src,0,sky,src.width,src.height-sky,left,edge,span,H-edge+16);
 c.fillStyle=grad(c,0,edge-164,0,edge+7,'#1b397200','#03255425','#162b643c','#18397502');c.fillRect(0,edge-164,390,176);
 for(let i=0;i<45&&!reduce;i++){
  const q=absSin(clock*1.1+i*45)**150;
  if(q>.05)ellipse(c,390*(.5+.50*cos(17.24*i)),edge-(6+117*absSin(i*49.39)),1.3,1.3,'rgba(255,255,240,'+q*.91+')')
 }
 c.translate(gx,gy);c.scale(zoom,zoom);c.translate(-G,0);
 c.lineCap='round';c.lineJoin='round';
 const off=(unit(5.5)-m0)*(1.275+riseAt(t));
 seg(c,-120,0,560,0,'#fcffd7d9',1.75);seg(c,-120,off,560,off,'#fffdd9bd',2.16);
 ellipse(c,center-shiftAt(t,s)*(unit(0)-m0),spot+riseAt(t)*(unit(0)-m0),14.6,2.75,'#fffce6ed');
 net(c,p,s,t,reduce);
 const paintBall=()=>{
  if(p.hide)return;
  const flying=t>=CONTACT&&p.dt<.18;
  shadow(c,p.x-3,p.ground,p.r*1.56,p.r*.355,.82-clamp((p.ground-p.y-p.r)/95,0,.66));
  if(flying&&!reduce){
   c.save();
   for(let i=7;i>0;i--){const prev=flight(Math.max(CONTACT,t-i*8),s);c.globalAlpha=(8-i)*.029*clamp((t-CONTACT)/47)*(1-ease(p.dt,0,.18));ellipse(c,prev.x,prev.y,prev.r*.92,prev.r*.84,'#fffbe3')}
   c.restore()
  }
  const spin=Math.max(0,Math.min(t,p.impact)-CONTACT)*.021+(s.kind==='goal'?.002:-.015)*Math.max(0,t-p.impact);
  football(c,p.x,p.y,p.r,spin,s.side)
 };
 const behind=(p.dt>=0&&(s.kind==='goal'||s.kind==='wide'));
 if(behind)paintBall();
 actor(c,A,'k',t,s,reduce);
 if(!behind&&t<=CONTACT)paintBall();
 actor(c,A,'s',t,s,reduce);
 if(!behind&&t>CONTACT)paintBall();
 if(!reduce)turf(c,t,s);
 c.restore();
 if(won&&!reduce)confetti(c,(t-3000)/1000,H);
}
root.Pitch={drawScene,geometry,lookup,impactTime,flight,football};
})(globalThis)
