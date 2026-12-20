(function(root){
'use strict';
const OPEN=20000, CONTACT=1300, ARRIVAL=1800, OUTCOME=3000, PERIOD=25000, ODDS=[125,375];
const clamp=(v,l=0,h=1)=>Math.min(h,Math.max(l,v));
function choose(rng=Math.random) {
 const u=rng(),kind=u<.75?'goal':u<.92?'save':u<.96?'post':'wide';
 const side=rng()<.5?-1:1;
 const z=rng();
 return {kind,side,high:z>.54,corner:rng(),dive:kind==='save'?side:kind==='goal'&&z<.77?-side:side};
}
function initial(t=Date.now()){
 return {version:1,created:t,start:t,id:1,cash:1000000,selection:0,amount:100,bet:null,shot:null,history:[],sound:true};
}
function phase(t){return t<OPEN?'open':t<OPEN+OUTCOME?'kick':'result'}
function credit(cents,bet,shot) {
 const won=!!bet&&((shot.kind==='goal')===(bet.pick===0));
 const stake=bet?bet.amount*100:0,payout=won?bet.amount*bet.odds:0;
 return {stake,payout,net:payout-stake,won,cash:cents+payout};
}
function advance(s,now,rng=Math.random) {
 let delta=now-s.start,changed=false;
 if(delta<0) return false;
 if(delta>=OPEN&&!s.shot){s.shot=choose(rng);changed=true}
 if(delta>=OPEN+OUTCOME && !s.result) {
  const paid=credit(s.cash,s.bet,s.shot);
  s.result={...paid,id:s.id,time:s.start+OPEN+OUTCOME,bet:s.bet,shot:s.shot};
  s.cash=paid.cash;
  if(s.bet){s.history.unshift(s.result);s.history.length=Math.min(50,s.history.length)}
  changed=true;
 }
 if(delta>=PERIOD) {
  const n=Math.floor(delta/PERIOD);
  s.id+=n;s.start+=n*PERIOD;s.bet=null;s.shot=null;s.result=null;
  advance(s,now,rng);changed=true;
 }
 return changed;
}
function valid(s,now){
 return now>=s.start&&now<s.start+OPEN&&!s.bet&&!s.shot;
}
function place(s,now,expected) {
 if(expected!==s.id||!valid(s,now))return 'Приём ставок завершён';
 if(!Number.isSafeInteger(s.amount)||s.amount<1||s.amount>1000000)return 'Сумма от 1 до 1 000 000 ₽';
 if(s.amount*100>s.cash)return 'Недостаточно средств';
 s.bet={pick:s.selection,amount:s.amount,odds:ODDS[s.selection]};
 s.cash-=s.amount*100;
 return '';
}
const labels=['Забьёт','Не забьёт'],names={goal:'Гол!',save:'Сейв!',post:'Штанга!',wide:'Мимо!'};
const cash=(c)=>String(Math.floor(Math.abs(c)/100)).replace(/\B(?=(\d{3})+(?!\d))/g,' ')+(c%100?','+String(Math.abs(c)%100).padStart(2,'0'):'')+' ₽';
const net=c=>(c>0?'+':c<0?'−':'')+cash(c);
root.Penalty={OPEN,CONTACT,ARRIVAL,OUTCOME,PERIOD,ODDS,clamp,choose,initial,credit,advance,place,valid,phase,labels,names,cash,net};
})(globalThis);
