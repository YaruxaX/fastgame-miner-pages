(function(root){
'use strict';
const {clamp,cash,net,labels,names,ODDS,OPEN,PERIOD}=Penalty;
const mix=(a,b,u)=>a+(b-a)*u;
const ease=(x)=>{x=clamp(x);return x*x*(3-2*x)};
const navy='#081e42',muted='#bad1ec',white='#fff',mint='#76f6a4',gold='#ffdc72';
function fill(c,x,y,w,h,r,f,st,lw=1){
 r=Math.min(r,w/2,h/2);c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();c.fillStyle=f;c.fill();
 if(st){c.strokeStyle=st;c.lineWidth=lw;c.stroke()}
}
function gradient(c,y,h,...arr){const f=c.createLinearGradient(0,y,0,y+h);arr.forEach((z,i)=>f.addColorStop(i/(arr.length-1),z));return f}
function text(c,x,y,s,z=16,col=white,weight=700,align='center',limit=390,italic=false){
 c.save();c.font=(italic?'italic ':'')+weight+' '+z+'px "Helvetica Neue",Arial,sans-serif';c.fillStyle=col;c.textAlign=align;c.textBaseline='alphabetic';c.fillText(s,x,y+z*.345,limit);c.restore()
}
function icon(c,t,x,y,z,color){
 c.save();c.translate(x,y);c.scale(z/24,z/24);c.strokeStyle=color;c.lineJoin='round';c.lineWidth=2.1;c.lineCap='round';
 const line=(...p)=>{c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.stroke()};
 const arc=(x,y,r,a,b)=>{c.beginPath();c.arc(x,y,r,a,b);c.stroke()};
 if(t==='sound'||t==='mute'){
  line(-10,-3,-6,-3,-1,-8,-1,8,-6,3,-10,3,-10,-3);c.fillStyle=color;c.fill();
  if(t==='sound'){arc(0,0,5,-.77,.77);arc(0,0,9,-.86,.86)}
  else{line(4,-3,10,3);line(4,3,10,-3)}
 }else if(t==='menu'){for(let y of [-6,0,6])line(-8,y,8,y)}
 else if(t==='history'){arc(0,0,9,-Math.PI*.87,Math.PI*.99);line(-10,-9,-9.5,-3.5,-4.5,-4);line(0,-5,0,0,4,2)}
 else if(t==='check'){c.lineWidth=3;line(-7,0,-2,5,8,-6)}
 else if(t==='wallet'){line(8,-5,-8,-5,-8,-8,6,-10,6,-5);line(9,-2,9,-5,-9,-5,-9,8,9,8,9,5);line(10,-1,4,-1,4,4,10,4,10,-1)}
 else if(t==='minus'||t==='plus'){line(-6,0,6,0);if(t==='plus')line(0,-6,0,6)}
 c.restore()
}
function stageHeight(H,ms,bet,preview){
 const deck=Math.min(260,H*.346),u=preview?1:Math.max(bet?ease((ms-bet.at)/420):0,ease((ms-OPEN)/440));
 return H-mix(deck,134,u*(preview?1:1-ease((ms-PERIOD+420)/420)))
}
function draw(c,A,H,v){
 const {s,ms,clock,preview,reduce,shot,result,sound}=v,bet=preview?null:s.bet;
 const S=stageHeight(H,ms,bet,preview),t=ms-OPEN,open=t<0,settled=t>=3000;
 const hot={};const bind=(id,x,y,w,h,label,pressed)=>{hot[id]={x,y,w,h,label,pressed}};
 c.save();c.beginPath();c.rect(0,0,390,S+8);c.clip();
 Pitch.drawScene(c,A,S,t,clock,shot,reduce,result?.won);c.restore();
 c.fillStyle=gradient(c,0,138,'#0025614f','#00256100');c.fillRect(0,0,390,138);
 for(let [id,x,label] of [['menu',31,'Меню и правила'],['sound',359,sound?'Выключить звук':'Включить звук']]){
  fill(c,x-19,13,38,38,19,'#062453dc','#ffffff4b');
  icon(c,id==='menu'?'menu':sound?'sound':'mute',x,32,21,white);bind(id,x-23,8,46,48,label)
 }
 // The match title recedes during the run-up. The countdown ends at the actual cutoff.
 if(open||preview){
  if(preview){fill(c,124,16,142,31,16,'#041b3fdd');text(c,195,31,'ПРОСМОТР',14,white,800)}
  else{
   c.save();c.translate(195,43);c.transform(1,-.018,-.078,1,0,0);c.textAlign='center';
   c.font='900 32px "Helvetica Neue",Arial,sans-serif';c.lineJoin='round';
   c.strokeStyle='#59280ca1';c.lineWidth=2.8;c.strokeText('ПЕНАЛЬТИ',0,2.4,214);
   for(let j=3;j>=1;j--){c.fillStyle=j===1?'#e56c08':'#9e4607';c.fillText('ПЕНАЛЬТИ',0,j,214)}
   c.fillStyle=gradient(c,-25,26,'#fff8c4','#ffdb55','#ff9d12');c.fillText('ПЕНАЛЬТИ',0,0,214);c.restore()
  }
 }
 if(open){
  const left=OPEN-ms,n=Math.ceil(left/1000),last=n<=3;
  const wid=148;
  c.save();c.translate(195,94);
  const b=1+(last&&!reduce?.055*Math.exp(-((n*1000-left)/155)):0);c.scale(b,b);
  fill(c,-wid/2,-33,wid,65,25,gradient(c,-33,65,'#103969f5','#061c42f7'),'#ffffff65');
  text(c,0,-6,'00:'+String(n).padStart(2,'0'),37,last?'#ffdc6a':white,900,'center',132,true);
  fill(c,-53,16,106,5,3,'#02152c');fill(c,-53,16,106*clamp(left/OPEN),5,3,last?'#ffc44b':'#35e580');
  c.restore();
 }else if(!settled){
  if(t<940){c.save();c.globalAlpha=1-ease((t-560)/380);
   fill(c,106,preview?63:22,178,38,20,'#061d42ed');
   text(c,195,preview?82:41,preview?'Пенальти':'Ставки закрыты',17,white,800);c.restore()}
 }else{
  const q=reduce?1:ease((t-3000)/185);c.save();c.translate(195,95);c.scale(.85+.15*q,.85+.15*q);c.globalAlpha=q;
  fill(c,-100,-31,200,62,23,'#061d42f7','#ffffff7a');
  text(c,0,-2,names[shot.kind].toUpperCase(),32,white,900,'center',176,true);c.restore()
 }
 const k=(H-S)/260,y=S,small=H-S<199||bet||!open||preview;
 fill(c,0,y,390,H-S+32,26,gradient(c,y,H-y,'#0b2e60','#071c3d','#041631'),'#91c2ff88',1.3);
 const wallet=(cy,enabled=true)=>{
  icon(c,'wallet',27,cy,20,'#f7d16a');text(c,45,cy,cash(s.cash),18,white,700,'left',147);
  let mx=45+Math.min(147,measure(c,cash(s.cash),18))+10;
  fill(c,mx,cy-10,50,20,7,'#ffdc7c27');text(c,mx+25,cy,'ДЕМО',11.5,gold,800);
  icon(c,'history',354,cy,20,muted);if(enabled)bind('history',319,cy-21,61,42,'История ставок')
 };
 if(!small){
  for(let i=0;i<2;i++){
   let sel=i===s.selection,x=15+i*185,w=175,a=y+15*k,h=76*k;
   fill(c,x,a,w,h,16,sel?gradient(c,a,h,'#105751','#0b4147'):'#183963',sel?'#35e888':'#36547a',sel?2:1);
   text(c,x+w/2,a+h*.29,labels[i],17,sel?'#c1ffdc':'#dceaff',700);
   text(c,x+w/2,a+h*.692,(ODDS[i]/100).toFixed(2),31,white,900,'center',120,true);
   if(sel){fill(c,x+w-29,a+10,19,19,10,'#43ed8c');icon(c,'check',x+w-19.5,a+19.5,14,'#143838')}
   bind('pick'+i,x,a,w,h,labels[i]+' '+(ODDS[i]/100).toFixed(2),sel)
  }
  wallet(y+114*k);
  [100,300,500,1000].forEach((value,i)=>{
   const sel=s.amount===value,x=15+92*i;
   fill(c,x,y+137*k,84,38*k,11,sel?'#26476c':'#142f53',sel?'#85adc9':'#254366');
   text(c,x+42,y+156*k,value===1000?'1 000':String(value),16,white,700);
   bind('preset'+i,x,y+135*k,84,43*k,'Сумма '+value+' рублей',sel)
  });
  const yy=y+188*k,h=55*k,cy=yy+h/2;
  fill(c,15,yy,172,h,15,'#031730','#294969');
  icon(c,'minus',36,cy,22,muted);icon(c,'plus',166,cy,22,muted);
  text(c,101,cy,cash(s.amount*100),19,white,800,'center',93);
  bind('minus',15,yy,41,h,'Уменьшить сумму');bind('amount',56,yy,90,h,'Изменить сумму, '+cash(s.amount*100));bind('plus',146,yy,41,h,'Увеличить сумму');
  const low=s.cash<s.amount*100;
  fill(c,197,yy+3,178,h,16,low?'#294669':'#067333');
  fill(c,197,yy,178,h,16,low?'#35567e':gradient(c,yy,h,'#59f37a','#18d95e','#06b74f'),low?'#577190':'#91fd9c');
  if(low)text(c,286,cy,'Пополнить демо',16,white,700);
  else{text(c,286,cy+1.6,'СТАВКА',22,'#0a873e',900,'center',156,true);text(c,286,cy,'СТАВКА',22,white,900,'center',156,true)}
  bind('bet',197,yy,178,h,low?'Пополнить демо-баланс':'Поставить '+cash(s.amount*100)+' на «'+labels[s.selection]+'»')
 }else {
  const cy=y+32;
  if(preview){
   text(c,195,cy,'Просмотр без ставки',19,white,700);
   fill(c,45,y+64,300,49,14,'#174570','#37618c');text(c,195,y+88,'Вернуться в игру',17,white,700);bind('back',45,y+64,300,49,'Вернуться в игру')
  }else if(settled&&bet&&result){
   text(c,19,y+26,result.won?'Выигрыш':'Ставка не сыграла',19,result.won?mint:white,800,'left');
   text(c,370,y+26,net(result.net),21,result.won?mint:'#ffbfad',800,'right',143);
   text(c,19,y+55,labels[bet.pick]+'  ·  '+cash(bet.amount*100)+'  ×  '+(bet.odds/100).toFixed(2),15,muted,600,'left',192);
   text(c,370,y+55,'Выплата '+cash(result.payout),15,white,600,'right',163);
   wallet(y+99);
  }else if(bet){
   icon(c,'check',26,cy,20,mint);text(c,44,cy,open?'Ставка принята':'Ставка в игре',18,mint,700,'left');
   text(c,371,cy,cash(bet.amount*100),18,white,800,'right',149);
   text(c,18,y+62,labels[bet.pick]+'  ×  '+(bet.odds/100).toFixed(2),16,white,700,'left');
   text(c,371,y+62,'К выплате '+cash(bet.amount*bet.odds),15,muted,600,'right',205);
   wallet(y+101)
  }else{
   text(c,195,y+36,'Раунд без ставки',20,white,700);
   text(c,195,y+79,'До нового раунда  '+Math.ceil((PERIOD-ms)/1000)+' с',17,muted,600)
  }
 }
 if(v.toast){let a=S-67;fill(c,30,a,330,47,18,'#041d40ef');text(c,195,a+23,v.toast,15,white,700,'center',308)}
 if(!reduce&&!preview&&ms>PERIOD-270){c.fillStyle='rgba(239,248,255,'+ease((ms-PERIOD+270)/270)*.9+')';c.fillRect(0,0,390,H)}
 if(!reduce&&!preview&&ms<175&&s.id>1){c.fillStyle='rgba(239,248,255,'+(1-ease(ms/175))*.9+')';c.fillRect(0,0,390,H)}
 return hot
}
function measure(c,v,size){c.save();c.font='700 '+size+'px "Helvetica Neue",Arial,sans-serif';const w=c.measureText(v).width;c.restore();return w}
root.MatchUI={draw,stageHeight};
})(globalThis);
