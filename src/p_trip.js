// ================= p_trip.js — домен «поездка» (A-14, ТЗ v2.4) =================
// Домен: trip — ход поездки: цепочки tripUpdate, startDay, tripFinish, nextZone, startTrip, showResult, learnQuit, startCut; карточка между экранами маршрута (TR.legCard), бесплатная пересадка МЦД (canPass/usePass), штраф с неуязвимостью (penalize), двери платформы/вагона/пересадки (r414PickDoor, ZONES.plat|mplat|xfer|car).
// Пункты ТЗ: A-14 (перенос живого кода из r41.js, r411.js, r412.js, r413.js, r414.js без изменения тел функций и порядка цепочек).
// Правило домена (A-04): только HOOK.* для глобальных функций — бывшие алиас-обёртки (константа-алиас + присваивание глобалу) стали
// HOOK.wrap(имя, '<домен>.<rфайл>_<строка>', function(<прежний алиас>, …){ прежнее тело }). Обёртки свойств объектов
// (ZONES.*, SEV.*, ACC.*, CUTS.*) остаются присваиванием свойства, как было. Где тело читало arguments — rest-параметр __a.
// Порядок блоков = порядок в старых файлах; домены A-14 подключаются сразу после tune.js и ДО p_events.js, поэтому
// цепочки (в т.ч. tripUpdate, startDay, tripFinish) те же по порядку: старые обёртки внутри, events/feel снаружи.
// Метка «← rXXX.js:N» — старое место (номера строк в карточках B…K ищите по имени функции, новое место — docs/ARCH_MAP.md).
// Мёртвый код (I-02…I-04) перенесён как есть: чистка — отдельными пунктами по «ок» Сергея.
'use strict';
P_MOD.trip={items:['A-14'],file:'p_trip.js',from:['r41.js','r411.js','r412.js','r413.js','r414.js']};
// @a14-legacy-begin — перенесённые тела без изменений: правила P_RULE (пустой catch, input.events.length=0) здесь не проверяются до I-02…I-04
// ← r41.js:118
// ---------- старт/финал дня: сейв маршрута, стаж (очки), дни, звёзды, открытия ----------
HOOK.wrap('startDay','trip.r41_118',function(_sd,idx,opts){ const plan=_sd(idx,opts); try{ if(save.segSave&&plan&&plan.route) { save.segSave.route=plan.route; store(); } if(TR) { TR.route=plan&&plan.route||0; TR.scrSeen=0; TR.legCard=null; } }catch(e){} return plan; });
// ← r41.js:119
HOOK.wrap('tripFinish','trip.r41_119',function(_tf,win,reason){ const pre=!TR.done&&TR.mode==='trip'&&TR.day; const d=TR.day; _tf(win,reason); if(!pre) return; try{ rt41Init();
    const R=TR.route?rt41(TR.route):null, wend=d.type==='weekend', r=save.routes; TR.newSt=[];
    const old=new Set([...LOC.map(l=>l[2]),...UNLOCK4.map(u=>u[1])]); TR.newUnlocks=(TR.newUnlocks||[]).filter(u=>!old.has(u));
    if(!wend&&r.lastDay!==d.seed){ r.days++; r.lastDay=d.seed; }
    if(win){ const sc=Math.max(0,TR.score|0); save.career+=sc; TR.careerGain=sc; if(R){ r.best[R.id]=Math.max(r.best[R.id]|0,sc); r.stars[R.id]=Math.max(r.stars[R.id]|0,TR.stars|0); } }
    const add=rt41Sync(); TR.newRoutes=add.map(R=>R.id); for(const R of add) TR.newUnlocks.unshift('МАРШРУТ '+R.id+' «'+R.n+'»'); if(add.length){ r.cur=r.cur; MAP5.msg={s:'НОВЫЙ МАРШРУТ!',t:6}; }
    store(); }catch(e){ console.error(e); } });
// ← r41.js:188
// ---------- В ПОЕЗДКЕ: чипы 3 экранов под часами + карточка между экранами (таймер стоит, тап — дальше) ----------
function rt41ScrOf(z){ return z&&z.scr|0; }
// ← r41.js:189
function rt41ScrProg(){ const zs=TR.zones||[], s=rt41ScrOf(TR.z); const idx=zs.map((q,i)=>[q,i]).filter(([q])=>rt41ScrOf(q)===s).map(([,i])=>i); if(!idx.length) return 0; return Math.max(0,Math.min(1,(TR.zi-idx[0]+.5)/idx.length)); }
// ← r41.js:207
HOOK.wrap('nextZone','trip.r41_207',function(_nz,...__a){ const prev=TR.z, ps=rt41ScrOf(prev); const r=_nz.apply(this,__a); try{ if(TR.mode==='trip'&&TR.route&&!TR.done&&prev&&TR.z&&TR.z!==prev){ const ns=rt41ScrOf(TR.z); if(ps&&ns>ps){ TR.legCard={t:0,len:window.__legCardLen!=null?window.__legCardLen:1.6,from:ps,to:ns}; R41.cardsShown=(R41.cardsShown||0)+1; } } }catch(e){} return r; });
// ← r41.js:208
HOOK.wrap('tripUpdate','trip.r41_208',function(_tu,dt){ const c=TR.legCard; if(c&&G.scene==='trip'&&!TR.done){ c.t+=dt; const tap=c.t>.25&&input.events.some(e=>e.t==='tap'||e.t==='key'||e.t==='down'); input.events.length=0; if(tap||c.t>=c.len){ TR.legCard=null; R41.cardSkipped=(R41.cardSkipped||0)+(tap?1:0); } return; } return _tu(dt); },{replace:true,why:'A-14: ранний выход без оригинала, как в r41.js:208'});
// ← r41.js:209
HOOK.wrap('startTrip','trip.r41_209',function(_st,...__a){ const r=_st.apply(this,__a); TR.legCard=null; return r; }); if(window.__trip) __trip.startTrip=startTrip;
// ← r41.js:222
// ---------- МЦД → метро: пересадка бесплатно (маршрут 7 начинается с МЦД, второй жетон не нужен) ----------
function rt41FreeXfer(){ try{ if(TR.mode!=='trip'||!TR.route||!TR.z||TR.z.k!=='gate'||TR.xferUsed) return false; const p=TR.paid; if(!p||p.how==='debt') return false; const min=(G.time-p.t)/60, lim=(typeof M3!=='undefined'&&M3.TR_MIN)||90; return min<=lim; }catch(e){ return false; } }
// ← r41.js:223
HOOK.wrap('canPass','trip.r41_223',function(_cp,...__a){ return rt41FreeXfer()||_cp.apply(this,__a); },{replace:true,why:'A-14: ранний выход без оригинала, как в r41.js:223'});
// ← r41.js:224
HOOK.wrap('usePass','trip.r41_224',function(_up,...__a){ if(rt41FreeXfer()){ TR.xferUsed=1; try{ pop('ПЕРЕСАДКА С МЦД — БЕСПЛАТНО',G.hero.x,G.hero.y-56,'#7af0a0',8); }catch(e){} if(typeof tev==='function') tev('r41_free_xfer'); return .5; } return _up.apply(this,__a); },{replace:true,why:'A-14: ранний выход без оригинала, как в r41.js:224'});
// ← r41.js:225
HOOK.wrap('startDay','trip.r41_225',function(_sd,...__a){ const r=_sd.apply(this,__a); TR.xferUsed=0; return r; });
// ← r41.js:231
HOOK.wrap('nextZone','trip.r41_231',function(_nz2,...__a){ try{ const h=G.hero; if(h&&h.hide&&TR.z&&TR.z.k==='street'){ h.hide=false; h.noSolid=false; } }catch(e){} return _nz2.apply(this,__a); });
// ← r411.js:10
// ---------- 7) лёд: падение (поза «лежит» 0.6 с → встаёт 0.3 с), −2 с, затем 0.6 с неуязвимости: штрафы не начисляются ----------
HOOK.wrap('penalize','trip.r411_10',function(_pz,...__a){ let [sec,src]=__a; const h=G.hero; if(h&&h.inv411>0&&src!=='ice') { tev('pen_inv'); return; } return _pz.apply(this,__a); },{replace:true,why:'A-14: ранний выход без оригинала, как в r411.js:10'});
// ← r411.js:15
// бот (только тесты): на карточке-объяснении через 0.6 с жмёт первую кнопку, как раньше делал авто-таймер
HOOK.wrap('tripUpdate','trip.r411_15',function(_tu,dt){ const m=TR.smod; if(m&&m.noAuto411&&window.__botTick&&!paused&&m.t>.6){ const o=m.opts[0]; TR.smod=null; o&&o[2](); } return _tu(dt); });
// ← r411.js:38
HOOK.wrap('tripUpdate','trip.r411_38',function(_tu,dt){ const r=_tu(dt); try{ if(G.scene==='trip'&&TR.z&&!TR.smod&&!TR.legCard&&!paused) npcUnstick411(TR.z,dt); }catch(e){ console.error(e); } return r; });
// ← r412.js:167
HOOK.wrap('tripUpdate','trip.r412_167',function(_tu,...__a){ let [dt]=__a; const z=TR.z, live=G.scene==='trip'&&z&&!TR.smod&&!paused;
    const pre=live&&z.k==='mtrain'?new Map(z.npcs.map(e=>[e,e.x])):null, ids=live?new Set(z.npcs):null;
    const cofL=live&&z.k==='street'&&z.ev==='coffee'&&z.q?z.q.filter(e=>z.npcs.includes(e)):null;
    const cofX=cofL?new Map(z.q.filter(e=>!e.leave).map(e=>[e,e.x])):null;
    const preF=live?z.npcs.map(e=>[e,e.face]):[]; // стоящий не «мигает» разворотами чаще 1 раза за 0.4 с
    const hN0=e=>{ const h=G.hero; return h&&Math.abs(e.x-h.x)<30&&Math.abs(e.y-h.y)<16; }, hN=e=>e.inSoft||hN0(e); // рядом с героем — не «замораживать» (герой толкает/проходит)
    const preO=live?z.npcs.filter(e=>!e.ctl&&!e.sit&&!e.slip412&&e!==G.hero&&!hN0(e)).map(e=>[e,e.x,e.y]):[]; // «дрожь на месте»: толкает вперёд, отбрасывает назад
    const preW=live?z.npcs.filter(e=>e.wait411>0&&!e.ctl&&!e.slip412&&!hN(e)).map(e=>[e,e.x,e.y]):[]; // ждёт (idle) — не скользит боком
    const pinT=pre?z.npcs.filter(e=>!e.pin&&(e.seek!==undefined||e.leaving!==undefined)):[]; for(const e of pinT){ e.pin=true; e.p412=1; } // идущие к месту/к двери — не под правило «не под кнопками»
    const r=_tu.apply(this,__a);
    for(const e of pinT){ if(e.p412){ e.p412=0; if(!e.sit) e.pin=false; } }
    const mid=live&&z.k==='car'?z.npcs.map(e=>[e,e.x,e.y]):null; // вагон: правки r412 не дают рывков >0.4 px/кадр (V40 плавность)
    try{ if(!live||TR.z!==z||!(dt>0)) return r;
      if(pre&&z.tbs){ for(const e of z.npcs) if(!pre.has(e)&&e.seek!==undefined){ const d=z.tbs.map(t=>t.door).filter(x=>x!=null).reduce((a,b)=>Math.abs(b-e.x)<Math.abs(a-e.x)?b:a,1e9); if(Math.abs(d-e.x)<130){ const k=(R412.dk=R412.dk||{})[d]=(R412.dk[d]||0)+1, off=[0,-9,9,-18,18][(k-1)%5]; e.x=d+off; if(z.y0!==undefined&&z.y1!==undefined) e.y=Math.max(z.y0+2,Math.min(z.y1-2,e.y+((k-1)%3-1)*5)); } } R412.dk={}; for(const e of z.npcs) if(e.seek!==undefined){ const d=z.tbs.map(t=>t.door).filter(x=>x!=null).find(x=>Math.abs(x-e.x)<20); if(d!==undefined) R412.dk[d]=(R412.dk[d]||0)+1; } }
      if(pre){ const mx=Math.max(2,140*dt); for(const e of z.npcs){ const x0=pre.get(e); if(x0===undefined||e.sit||e.ctl||e.pin||e.ghost||e.leaving!==undefined||e.seek!==undefined) continue; const d=e.x-x0; if(Math.abs(d)>6){ e.x=x0+Math.sign(d)*mx; e.face=Math.sign(d); e.slide412=.15; } if(e.slide412>0){ e.slide412-=dt; e.set('walk'); } } }
      if(z.k==='plat'&&z.L!==undefined||z.k==='plat'){ const L=z.len||z.L||W; for(const e of z.npcs) if(!ids.has(e)&&e.door&&!e.out){ if(e.x<=6&&e.x-G.cam>-20) e.x=Math.min(6,G.cam-26); else if(e.x>=L-6&&e.x-G.cam<W+20) e.x=Math.max(L-6,G.cam+W+26); } }
      if(z.k==='mplat'&&z.hx===undefined){ for(const e of z.npcs) if(!ids.has(e)&&e.hx!==undefined&&!e.ctl){ const sx=e.x-G.cam; if(Math.abs(e.x-(SA.l+70))<1&&sx>-20) e.x=G.cam-24; else if(Math.abs(e.x-(W-140))<1&&sx<W+20) e.x=G.cam+W+24; } }
      if(z.k==='gate'){ for(const e of z.npcs) if(!ids.has(e)&&!e.ctl&&e.x<=14&&e.x-G.cam>-20){ e.x=r412Off(z); e.in412=1; } }
      if(cofL){ for(const e of cofL) if(!z.npcs.includes(e)&&e.x-G.cam<W+30&&e.x-G.cam>-30){ e.q=0; e.left412=1; e.ghost=true; e.noSolid=true; e.wait411=0; z.npcs.push(e); } }
      if(z.k==='street'&&z.ev==='coffee'){ for(const e of z.npcs){ if(e.left412){ e.x+=30*dt; e.face=1; e.wait411=0; e.side411=0; e.set('walk'); } else if(e.q&&!ids.has(e)&&e.x-G.cam>-20&&e.x-G.cam<W+20){ e.x=Math.min(e.x,r412Off(z)); e.set('walk'); } else if(e.q&&!e.leave&&e.vx>0) e.set('walk'); }
        if(cofX){ let i=0; for(const e of z.q){ if(e.leave) continue; const tx=z.kx-6-i*15; i++; e.wait411=0; e.side411=0; const x0=cofX.get(e); if(x0!==undefined&&e.x<tx-.5&&e.x-x0<13*dt){ e.x=Math.min(tx,x0+26*dt); e.face=1; e.set('walk'); } } }
        z.npcs=z.npcs.filter(e=>!(e.left412&&e.x-G.cam>W+40)); }
      if(z.k==='street'&&z.ev==='light'&&z.wait){ for(const e of z.wait){ if(!ids.has(e)&&!e.go&&e.x-G.cam>-20){ e.tx412=e.x; e.x=Math.min(e.x,r412Off(z)); }
          if(e.tx412!==undefined){ if(e.go){ e.tx412=undefined; continue; } const stuck=e.lx412!==undefined&&Math.abs(e.x-e.lx412)<.05; if(e.x<e.tx412-.5&&!stuck){ e.x=Math.min(e.tx412,e.x+34*dt); e.face=1; e.set('walk'); e.lx412=e.x; } else { e.tx412=undefined; e.lx412=undefined; e.set('idle'); } } } }
      for(const [e,f] of preF){ e.fT412=(e.fT412||0)+dt; if(e.face!==f){ if(e.fT412<(e.st==='idle'?.4:.3)&&!e.slip412&&!e.ctl&&e!==G.hero) e.face=f; else e.fT412=0; } }
      for(const [e,x,y] of preO){ const o=r412Own(e,'os412',()=>({t:0,n:0,s:0,h:0})); if(o.h>0&&(e.inSoft||o.sf>0)){ o.h-=dt; e.x=x+(e.x-x)*.3; e.y=y+(e.y-y)*.3; e.set('idle'); continue; } if(e.inSoft) o.sf=.6; else if(o.sf>0) o.sf-=dt; if(o.h>0){ o.h-=dt; e.x=x; e.y=y; if(e.blockT!==undefined||e.flow) e.blockT=Math.max(e.blockT||0,dt*1.5); e.set('idle'); continue; } const dx=e.x-x; if(Math.abs(dx)>.05){ const sg=Math.sign(dx); if(o.s&&sg!==o.s) o.n++; o.s=sg; } o.t+=dt; if(o.t>=1||o.n>=3){ if(o.n>=3&&Math.abs(e.x-(o.x0??e.x))<6){ o.h=(o.rep=(o.rep||0)+1)>1?2.5:1.2; e.x=x; e.y=y; e.set('idle'); } o.t=0; o.n=0; o.x0=e.x; } if(o.x0===undefined) o.x0=e.x; }
      for(const [e,x,y] of preW) if(e.wait411>0&&!e.inSoft){ e.x=x; e.y=y; e.side411=0; }
      if(z.k!=="street"&&z.y0!==undefined&&z.y1!==undefined){ for(const e of [...z.npcs,...(z.extra||[])]){ if(e===G.hero||e.ghost||e.seat||e.sit||e.ctl||e.hide||(e.z>0)) continue; if(e.y>z.y1+6){ const S=(z.solids||[]).find(q=>e.x>q[0]-(e.r||6)-1&&e.x<q[2]+(e.r||6)+1&&q[3]>=z.y1-2); if(S&&!e.noSolid){ const L=e.x-S[0], R=S[2]-e.x; e.x+=(L<R?-1:1)*150*dt; if(e.flow) e.dir=L<R?-1:1; } else e.y=Math.max(z.y1+6,e.y-40*dt); } else if(e.y<z.y0-6) e.y=Math.min(z.y0-6,e.y+40*dt); } } // вытолкнули за пол — плавно назад
      r412Destack(z,dt);
      if(mid){ const m=24*dt; for(const [e,x,y] of mid){ if(e.slip412) continue; if(Math.abs(e.x-x)>m) e.x=x+Math.sign(e.x-x)*m; if(Math.abs(e.y-y)>m) e.y=y+Math.sign(e.y-y)*m; } }
      { for(const e of z.npcs){ if(e===G.hero||e.slip412||(e.st!=='walk'&&!(e.wp412&&e.wp412.i>0))){ e.wp412=null; continue; } const w=r412Own(e,'wp412',()=>({x:e.x,y:e.y,t:0,i:0,n:0,h:[]})); w.t+=dt; w.T=(w.T||0)+dt; w.h.push([e.x,e.y,w.T]); while(w.h.length&&w.T-w.h[0][2]>1.15) w.h.shift(); for(const q of w.h){ const a=w.T-q[2]; if(a<.45) break; if(Math.hypot(e.x-q[0],e.y-q[1])<(a<.6?1.6:2.3)){ w.i=Math.max(w.i,.3); break; } } /* по времени */ if(w.i>0){ w.i-=dt; e.set('idle'); } if(w.ax===undefined||Math.hypot(e.x-w.ax,e.y-w.ay)>2){ w.ax=e.x; w.ay=e.y; w.at=0; } w.at+=dt; if(w.at>.5){ w.i=Math.max(w.i,.1); e.set('idle'); } if(w.t>=.5){ const d=Math.hypot(e.x-w.x,e.y-w.y); if(d<1.2){ w.i=.5; w.n++; e.set('idle'); if(w.n>=1&&e.seek!==undefined&&!e.sit&&z.k==='mtrain') e.seek=undefined; } else w.n=0; w.x=e.x; w.y=e.y; w.t=0; } } } // «шаг на месте»: стоит, а не перебирает ногами (по итоговой позиции кадра)
    }catch(e){ if(!R412.err) R412.err=String(e); }
    return r; });
// ← r413.js:69

// финиш одиночной зоны: НЕ ставим save.learned*, возвращаем в подменю
HOOK.wrap('tripFinish','trip.r413_69',function(_tf,...__a){ let [win,reason]=__a;
    if(TR._r413one){ if(TR.done) return; TR.done=true; TR.win=true; G.done=true; G.win=true; G.doneT=0; musOn=false;
      r413MigLearnOne(); save.learnOne[TR._r413one.key]=1; try{ store(); }catch(e){} SFX.win(); return; }
    return _tf.apply(this,__a); },{replace:true,why:'A-14: ранний выход без оригинала, как в r413.js:69'});
// ← r413.js:73
HOOK.wrap('showResult','trip.r413_73',function(_sr,...__a){
    if(TR._r413one){ const ch=TR._r413one.ch; TR._r413one=null; TR.mode='learned'; toTitle(); G.lpick={ch}; say('Готово! Ещё раз или назад',3,P.neonLime); return; }
    return _sr.apply(this,__a); },{replace:true,why:'A-14: ранний выход без оригинала, как в r413.js:73'});
// ← r413.js:77
// выход из обучения одиночной зоны (ПРОПУСТИТЬ / learnQuit) → в подменю
if(typeof learnQuit==='function') HOOK.wrap('learnQuit','trip.r413_77',function(_lq,...__a){ if(TR._r413one){ const ch=TR._r413one.ch; tev('learn_one_skip'); TR.done=true; TR.lcard=null; TR._r413one=null; musOn=false; toTitle(); G.lpick={ch}; say('Можно выбрать другую подлокацию',2.2,P.neonLime); return; } return _lq.apply(this,__a); },{replace:true,why:'A-14: ранний выход без оригинала, как в r413.js:77'});
// ← r413.js:79
// карточка ПЕРЕХОД после init зоны
HOOK.wrap('tripUpdate','trip.r413_79',function(_tu,...__a){ let [dt]=__a;
    if(TR._r413passCard&&TR.z&&TR.z.k==='passage'&&!TR.smod&&TR.fade<=0){ TR._r413passCard=0;
      if(typeof st4Modal==='function') st4Modal({id:'tut',title:'НОВОЕ · ПЕРЕХОД',text:'Подземный переход: держись свободной стороны, у ларьков пахнет, у музыканта можно дать чаевые. Иди вправо.',opts:[['ПОНЯТНО','#2aa860',()=>{ tev('stut_passage'); }]]});
      else if(typeof say==='function') say('ПЕРЕХОД: держись свободной стороны →',3,'#9cf'); }
    return _tu.apply(this,__a); });
// ← r414.js:173

// ---------- 4) ВОЙТИ у открытой двери: широкая зона, без ювелирной полоски ----------
// Было: |dx|<12..13 и y<y0+10/11 — нужно точно попасть на узкую кромку у вагона.
// Стало: примерно ширина двери ± запас по X и почти вся глубина платформы по Y.
const R414_DOOR_X=34;
// ← r414.js:174
// двери ~22–28 px, шаг ≥80 — соседние не пересекаются
function r414DoorY1(z){ return z.y1!==undefined?z.y1-2:z.y0+36; }
// ← r414.js:175
function r414PickDoor(z, doors){
  const h=G.hero; if(!doors||!doors.length) return null;
  if(!(z.ph==='open'||z.ph==='closing')||z.boarded) return null;
  let best=null, bestD=1e9;
  for(const d of doors){
    const dx=Math.abs(h.x-d.x); if(dx>R414_DOOR_X) continue;
    if(h.y<z.y0-4||h.y>r414DoorY1(z)) continue;
    const dist=dx+Math.max(0,h.y-z.y0)*.25;
    if(dist<bestD){ bestD=dist; best=d; }
  }
  return best;
}
// ← r414.js:187
function r414PatchAtDoor(Z, doorsOf){
  if(!Z||!Z.update) return;
  const _u=Z.update;
  Z.update=function(z,dt){
    const r=_u.call(this,z,dt);
    try{
      const open=z.ph==='open'||z.ph==='closing';
      if(open&&!z.boarded){
        const d=r414PickDoor(z, doorsOf(z));
        z.atDoor=d;
        if(d){
          if(!z.hint || !/ЖМИ/i.test(z.hint))
            z.hint=(d.cap!=null&&d.n>=d.cap)?'ЖМИ «ВОЙТИ» ЧАЩЕ!':'ЖМИ «ВОЙТИ»!';
        } else if(!z.hint || /полос|стрелк|встань у|к двери!/i.test(z.hint)){
          z.hint='подойди к открытой двери';
        }
      }
    }catch(e){}
    return r;
  };
}
// ← r414.js:208
r414PatchAtDoor(ZONES.plat, z=>z.doors);
// ← r414.js:209
r414PatchAtDoor(ZONES.mplat, z=>z.real||[]);
// ← r414.js:211
// обратный поезд (xfer): та же широкая зона
{ const X=ZONES.xfer; if(X&&X.update){ const _u=X.update; X.update=function(z,dt){ const r=_u.call(this,z,dt);
    try{ if(!z.boarded){ const h=G.hero; z.atDoor=Math.abs(h.x-z.doorX)<=R414_DOOR_X&&h.y>=z.y0-4&&h.y<=r414DoorY1(z);
      if(z.atDoor) z.hint='ЖМИ «ВОЙТИ»!'; else if(h.x>z.stA) z.hint='ПРОЕХАЛ! Выйди и садись в обратную сторону ←'; else z.hint='к двери обратного поезда ←'; }
    }catch(e){} return r; };
    X.tip=function(z){ return 'подойди к двери обратного поезда и жми «ВОЙТИ»'; };
  }
}
// ← r414.js:219
// выход из вагона: тоже не ювелирничать у двери
{ const C=ZONES.car; if(C&&C.update){ const _u=C.update; C.update=function(z,dt){ const r=_u.call(this,z,dt);
    try{ if(z.arrive&&!G.hero.seat&&z.doorsX&&z.doorsX.length){ const h=G.hero; const dn=z.doorsX.reduce((a,b)=>Math.abs(b-h.x)<Math.abs(a-h.x)?b:a);
      z.atExit=Math.abs(h.x-dn)<=R414_DOOR_X&&h.y>=z.y0-4&&h.y<=z.y0+28; }
    }catch(e){} return r; }; }
}
// ← r414.js:378
HOOK.wrap('startDay','trip.r414_379',function(_sd,idx,opts){
    opts=opts||{};
    const resume=!!opts.resume;
    const want=!!R414._wantWake; R414._wantWake=0;
    if(!(want&&!resume)) return _sd(idx,opts);
    const prev=window.__dayIntro; window.__dayIntro=false;
    let plan;
    try{ plan=_sd(idx,opts); } finally{ window.__dayIntro=prev; }
    try{
      const d=TR.day;
      if(!(d&&TR.mode==='trip')) return plan;
      if(save.calmIntro||save.calm||(typeof m5Calm==='function'&&m5Calm())) return plan;
      const sameDay=save.wakeSeed===d.seed;
      save.wakeSeed=d.seed; save.introSeed=d.seed; try{ store(); }catch(e){}
      const first=!save.cut||!save.cut.intro31;
      if(first){ save.cut=save.cut||{}; save.cut.intro31=1; save.cut.intro=1; try{ store(); }catch(e){} }
      // всегда кровать на m5Go (в т.ч. restart того же seed); затем day; длины не трогаем
      startCut('intro',()=>{
        startCut('day',()=>{ G.scene='trip'; tgBack(true); },{day:d});
      });
      void sameDay;
    }catch(e){ try{ G.scene='trip'; }catch(_){} }
    return plan;
  });
// ← r414.js:408

// ---------- 7) Обучение: узкий suppress office-финала (tripwin/late/depot), без G.doneT=9 shortcut ----------
// Оригинальный тайминг tripUpdate (doneT>1.2 → startCut) сохраняем; startCut для learn/_r413one
// просто вызывает done→showResult. Реальный trip (mode=trip) по-прежнему играет tripwin.
HOOK.wrap('startCut','trip.r414_409',function(_sc,...__a){ let [id,done,arg]=__a;
    try{
      const learn=TR&&(TR._r413one||(TR.mode&&String(TR.mode).startsWith('learn')));
      if(learn&&(id==='tripwin'||id==='late'||id==='depot')){
        R414.learnFinale=1;
        if(typeof done==='function') done();
        else if(typeof showResult==='function') showResult();
        R414.learnFinale=0;
        return;
      }
    }catch(e){}
    return _sc.apply(this,__a);
  },{replace:true,why:'A-14: ранний выход без оригинала, как в r414.js:409'});
// ← r414.js:454
HOOK.wrap('tripUpdate','trip.r414_455',function(_tu,...__a){ let [dt]=__a; const r=_tu.apply(this,__a); try{ const z=TR&&TR.z;
      // после crowdStep/softZones — иначе NPC снова уводят за y0 (npcstuck flo)
      if(z&&z.k==='passage'&&typeof r414PassFloor==='function') r414PassFloor(z);
      if(!R414._noUnmerge&&z&&(z.k==='mplat'||z.k==='plat'||z.k==='mgate')&&!TR.smod) r414UnmergeNpcs(z,dt);
    }catch(e){} return r; });
// @a14-legacy-end
