(async()=>{
'use strict';
const R=Penalty,one=id=>document.getElementById(id),cv=one('screen'),c=cv.getContext('2d',{alpha:false}),modal=one('modal'),inside=one('inside'),targets=one('targets');
const key='ls-penalty-demo-2',A={};
if(window.PACKED)document.documentElement.style.setProperty('--sky','url('+window.PACKED.stadium+')');
try{
 await Promise.all(['stadium',...new Set(Object.values(FRAMES).map(f=>'p'+f[0]))].map(async k=>{
  const a=new Image();a.src=window.PACKED?.[k]||'assets/'+k+'.webp';await a.decode();A[k]=a
 }))
}catch{one('loading').textContent='Не удалось загрузить стадион. Откройте файл заново.';return}
let s;try{s=JSON.parse(localStorage.getItem(key))}catch{}
const now=Date.now();
if(!s||s.version!==1||!Number.isSafeInteger(s.cash)||!s.start||!Array.isArray(s.history)||s.start>now+1000)s=R.initial(now);
function save(){try{localStorage.setItem(key,JSON.stringify(s))}catch{}}
R.advance(s,now);
if(!s.bet){s.start=now;s.shot=null;s.result=null}
save();
let H=844,scale=1,buttons={},toast='',expires=0,demo=null,lastClock=0,lastAudio=null,infoKey='',screen='',seen=0,pressedId=0;
const media=window.matchMedia('(prefers-reduced-motion: reduce)');
function size(){
 const w=window.innerWidth||390,h=window.innerHeight||844;
 let ww=Math.min(487,w,h*.595),hh=Math.min(1000,h,ww*2.36);
 const el=one('game');el.style.width=ww+'px';el.style.height=hh+'px';
 H=390*hh/ww;scale=Math.min(3,Math.max(1,window.devicePixelRatio||1));
 cv.width=Math.round(ww*scale);cv.height=Math.round(hh*scale);c.setTransform(cv.width/390,0,0,cv.height/H,0,0)
}
window.addEventListener('resize',()=>{size();paint(Date.now())});size();
one('loading').hidden=true;
function announce(t){one('status').textContent=t}
function message(msg){toast=msg;expires=Date.now()+1350;announce(msg)}
function sync(next){
 for(const id of Object.keys(buttons))if(!next[id]){buttons[id].remove();delete buttons[id]}
 for(const [id,v] of Object.entries(next)){
  let b=buttons[id];
  if(!b){
   b=buttons[id]=document.createElement('button');b.type='button';b.id=id;b.addEventListener('pointerdown',()=>pressedId=s.id);
   b.addEventListener('click',ev=>action(id,ev.detail===0?s.id:pressedId||s.id));
   targets.append(b)
  }
  const coords=[v.x,v.y,v.w,v.h,H].join('/');
  if(b.dataset.coords!==coords){
   b.style.cssText='left:'+v.x/3.9+'%;top:'+100*v.y/H+'%;width:'+v.w/3.9+'%;height:'+100*v.h/H+'%';b.dataset.coords=coords
  }
  if(b.getAttribute('aria-label')!==v.label)b.setAttribute('aria-label',v.label);
  if(v.pressed!==undefined&&String(v.pressed)!==b.getAttribute('aria-pressed'))b.setAttribute('aria-pressed',v.pressed)
 }
}
function open(title,contents,id='menu'){
 screen=id;one('heading').textContent=title;inside.innerHTML=contents;
 if(!modal.open)modal.showModal();modal.scrollTop=0
}
function close(){modal.close();screen=''}
one('dismiss').onclick=close;
modal.addEventListener('cancel',()=>{screen=''});
modal.addEventListener('click',e=>{if(e.target===modal){const b=modal.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)close()}});
function menu(){
 open('Пенальти',`<p class="muted">Демо · Виртуальные рубли</p>
 ${!s.bet&&!demo?'<p>Посмотреть удар без ставки</p><div class="takes"><button data-op="film" data-kind="goal">Гол</button><button data-op="film" data-kind="save">Сейв</button><button data-op="film" data-kind="post">Штанга</button><button data-op="film" data-kind="wide">Мимо</button></div>':''}
 <button data-op="rules">Как играть</button>
 <button data-op="history">История ставок</button>
 <button data-op="sound">${s.sound?'Выключить':'Включить'} звук</button>
 ${!s.bet&&!demo?'<button data-op="refill">Добавить 10 000 ₽ на демо-счёт</button>':''}
 <p class="muted">Пока меню открыто, таймер продолжает идти.</p>`)
}
function showRules(){
 open('Как играть',`<p>Каждые <strong>25 секунд</strong> футболист бьёт пенальти. Первые 20 секунд можно поставить, затем 5 секунд занимают удар и результат.</p><p>Выберите <strong>«Забьёт» ×1.25</strong> или <strong>«Не забьёт» ×3.75</strong>, укажите сумму и нажмите «Ставка». Сейв, штанга и промах означают «Не забьёт».</p><p>В раунде можно подтвердить одну ставку. После подтверждения её нельзя изменить. Без ставки можно смотреть игру.</p><p>Выплата включает ставку. Если поставить 100 ₽ на гол и угадать, поступит 125 ₽. Чистый выигрыш составит 25 ₽.</p><p class="muted">В демо шанс гола 75%. Направление удара и результат определяются в игре независимо от выбора. Здесь нет реальных платежей.</p><button data-op="menu">В меню</button>`,'rules')
}
function history(){
 const rows=s.history.map(h=>`<div class="row"><div>№${h.id} · ${R.names[h.shot.kind]}<small>${R.labels[h.bet.pick]}  ×${(h.bet.odds/100).toFixed(2)} · ${R.cash(h.stake)}</small></div><div class="${h.won?'plus':'loss'}">${R.net(h.net)}<small>Выплата ${R.cash(h.payout)}</small></div></div>`).join('');
 open('История ставок',(s.bet&&!s.result?'<p>№'+s.id+' · Ставка принята</p>':'')+(rows||'<p>Здесь появятся рассчитанные ставки.</p>')+'<button data-op="menu">В меню</button>','history')
}
function manual(){
 const id=s.id;
 open('Сумма ставки',`<form id="entry"><label for="amountValue">Сумма в виртуальных рублях</label>
 <input id="amountValue" type="text" inputmode="numeric" maxlength="7" autocomplete="off" value="${s.amount}">
 <p class="muted">На счёте ${R.cash(s.cash)}</p><p id="warning" role="alert"></p><button class="primary" type="submit">Применить</button></form>`,'amount');
 const field=one('amountValue');field.focus();field.select();
 one('entry').onsubmit=e=>{
  e.preventDefault();const a=Number(field.value);
  if(!R.valid(s,Date.now())||s.id!==id){close();return}
  if(!/^\d+$/.test(field.value)||!Number.isSafeInteger(a)||a<1||a>1000000){one('warning').textContent='Введите целое число от 1 до 1 000 000';return}
  s.amount=a;save();close();paint(Date.now())
 }
}
inside.addEventListener('click',e=>{
 const op=e.target.dataset.op;if(!op)return;
 Sfx.start(s.sound);
 if(op==='menu')menu();
 if(op==='history')history();
 if(op==='rules')showRules();
 if(op==='film'&&!s.bet){close();const kind=e.target.dataset.kind;
 const side=(kind==='wide'||kind==='save')?-1:1;
 const high=(kind==='goal'||kind==='wide');
 demo={start:Date.now(),shot:{kind,side,dive:side,high,corner:.7}};lastAudio=null;paint(Date.now())}
 if(op==='refill'&&!s.bet){s.cash+=1000000;save();close();message('Добавлено 10 000 демо-рублей');paint(Date.now())}
 if(op==='sound'){toggle();menu()}
});
function toggle(){s.sound=!s.sound;Sfx.start(s.sound);if(s.sound)Sfx.fx('select');save()}
function action(id,expected){
 const t=Date.now();if(R.advance(s,t))save();
 if(id==='sound')return toggle();
 Sfx.start(s.sound);
 if(id==='menu')return menu();
 if(id==='history')return history();
 if(id==='back'){demo=null;lastAudio=null;paint(t);return}
 if(demo||!R.valid(s,t)||expected!==s.id){paint(t);return}
 if(id==='amount')return manual();
 if(id==='bet'){
  if(s.amount*100>s.cash){open('Недостаточно средств','<p>Измените сумму ставки или пополните виртуальный счёт.</p><button class="primary" data-op="refill">Добавить 10 000 ₽</button>');return}
  const error=R.place(s,t,expected);if(error){message(error);return}
  s.bet.at=t-s.start;Sfx.fx('accept');announce('Ставка принята. '+R.labels[s.selection]+', '+R.cash(s.amount*100))
 }else{
  Sfx.fx('select');
  if(id.startsWith('pick'))s.selection=Number(id.slice(-1));
  if(id.startsWith('preset'))s.amount=[100,300,500,1000][Number(id.slice(-1))];
  if(id==='minus'||id==='plus')s.amount=R.clamp(s.amount+(id==='plus'?100:-100),1,1000000)
 }
 save();paint(t)
}
function audio(v,now){
 const q=v.ms,token=v.preview?'p'+demo.start:s.id,prev=lastAudio?.id===token?lastAudio.ms:q-20;
 const start=R.OPEN,hit=start+R.CONTACT,arr=start+Pitch.impactTime(v.shot?.kind);
 const emit=(at,id)=>{if(q>=at&&prev<at&&q-at<150)Sfx.fx(id)};
 if(!document.hidden){
  for(let n=3;n>=1;n--)emit(start-n*1000,'tick');
  emit(start,'whistle');emit(start+467,'step');emit(start+767,'step');emit(start+1067,'step');emit(hit,'kick');
  if(v.shot)emit(arr,v.shot.kind);
  if(v.result?.won)emit(start+R.OUTCOME,'win');
  if(q>=hit&&prev<hit&&q-hit<100&&!v.reduce&&navigator.vibrate)try{navigator.vibrate(24)}catch{}
 }
 lastAudio={ms:q,id:token}
}
function paint(now){
 if(R.advance(s,now)){
  save();if(screen==='amount')close();if(screen==='history')history()
 }
 if(demo&&now-demo.start>=5000){demo=null;lastAudio=null}
 const ms=demo?R.OPEN+now-demo.start:Math.max(0,now-s.start);
 const v={s,clock:now/1000,preview:!!demo,ms,sound:s.sound,reduce:media.matches,shot:demo?.shot||s.shot,result:demo?null:s.result,toast:now<expires?toast:''};
 audio(v,now);
 const key=s.id+'/'+R.phase(ms)+'/'+!!demo;
 if(key!==infoKey){infoKey=key;announce(demo?'Просмотр без ставки':ms<R.OPEN?'Открыт приём ставок. Баланс '+R.cash(s.cash):s.result?R.names[s.shot.kind]+(s.bet?' Результат '+R.net(s.result.net):' Без ставки'):'Ставки закрыты')}
 let n=Math.ceil((R.OPEN-ms)/1000);if(seen!==n){seen=n;one('time').textContent=n>0?'Осталось '+n+' с':'Ставки закрыты'}
 sync(MatchUI.draw(c,A,H,v))
}
function tick(ts){
 const now=Date.now(),ms=now-s.start;
 const moving=demo||ms>=R.OPEN-200||ms-s.bet?.at<480;
 if(ts-lastClock>=(moving?0:1000/31)){lastClock=ts;paint(now)}
 requestAnimationFrame(tick)
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){Sfx.enable(false);save()}else{Sfx.enable(s.sound);lastAudio=null;paint(Date.now())}
});
paint(Date.now());requestAnimationFrame(tick)
})()
