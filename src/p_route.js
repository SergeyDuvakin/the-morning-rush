// ================= p_route.js — домен «маршруты» (A-14, ТЗ v2.4) =================
// Домен: route — 8 маршрутов «от двери до двери» (ROUTES41, rt41*), открытие маршрутов и миграция сейва (migrate4, mergeCloud4), planRoute/planRoute2, unl4, nextUnlock4, dayWeather, map4Idx/map4Def, уведомление о новом маршруте в toMap.
// Пункты ТЗ: A-14 (перенос живого кода из r41.js без изменения тел функций и порядка цепочек).
// Правило домена (A-04): только HOOK.* для глобальных функций — бывшие алиас-обёртки (константа-алиас + присваивание глобалу) стали
// HOOK.wrap(имя, '<домен>.<rфайл>_<строка>', function(<прежний алиас>, …){ прежнее тело }). Обёртки свойств объектов
// (ZONES.*, SEV.*, ACC.*, CUTS.*) остаются присваиванием свойства, как было. Где тело читало arguments — rest-параметр __a.
// Порядок блоков = порядок в старых файлах; домены A-14 подключаются сразу после tune.js и ДО p_events.js, поэтому
// цепочки (в т.ч. tripUpdate, startDay, tripFinish) те же по порядку: старые обёртки внутри, events/feel снаружи.
// Метка «← rXXX.js:N» — старое место (номера строк в карточках B…K ищите по имени функции, новое место — docs/ARCH_MAP.md).
// Мёртвый код (I-02…I-04) перенесён как есть: чистка — отдельными пунктами по «ок» Сергея.
'use strict';
P_MOD.route={items:['A-14'],file:'p_route.js',from:['r41.js']};
// @a14-legacy-begin — перенесённые тела без изменений: правила P_RULE (пустой catch, input.events.length=0) здесь не проверяются до I-02…I-04
// ← r41.js:19
// =====================================================================================================
// ПОЛНЫЕ МАРШРУТЫ (ROUTES_SPEC round4): каждый день — ДОМ → ОФИС из 3 экранов; открываются целые маршруты (очки ИЛИ дни, что раньше)
// =====================================================================================================
const RT41_STREET=['light','puddles','promoter','pigeons','construction','accident','ice'], RT41_ST2=['scooters','couriers','coffee'], RT41_BC=['lift','stairs14','colleague'];
// ← r41.js:20
const ROUTES41=[
  {id:1,n:'ПЕРВЫЙ ДЕНЬ',idx:1,segs:['street1','metro','street2'],ev:['light'],evN:{street1:1,street2:0},stops:2,pts:0,days:0,len:'2:30–3:00',neu:'турникет, эскалатор, вагон'},
  {id:2,n:'ЧЕРЕЗ СВЕТОФОР',idx:4,segs:['street1','metro','street2'],ev:['light','puddles','pigeons','coffee'],evN:{street1:1,street2:1},stops:2,pts:1200,days:2,len:'3:20–3:50',neu:'светофор, лужи, кофейня'},
  {id:3,n:'С ПЕРЕСАДКОЙ',idx:8,segs:['street1','metro','street2'],ev:['light','puddles','promoter','pigeons','couriers','coffee'],evN:{street1:1,street2:1},transfer:1,stops:2,pts:3500,days:4,len:'4:00–4:30',neu:'пересадка, промоутер'},
  {id:4,n:'АВТОБУС ДО МЕТРО',idx:10,segs:['street1','metro','street2'],ev:['pigeons','construction','ice','puddles','scooters','couriers','coffee'],evN:{street1:1,street2:1},bus:1,stops:3,pts:6500,days:6,len:'4:20–4:50',neu:'автобус, стройка, самокаты'},
  {id:5,n:'БИЗНЕС-ЦЕНТР',idx:12,segs:['street1','metro','street2','bc'],ev:[...RT41_STREET,...RT41_ST2,...RT41_BC],evN:{street1:2,street2:1,bc:1},stops:3,pts:10000,days:8,len:'4:40–5:10',neu:'БЦ: турникет, лифт, лестница'},
  {id:6,n:'ПО КОЛЬЦУ (МЦК)',idx:14,segs:['street1','metro','mck','street2'],ev:[...RT41_STREET,...RT41_ST2],evN:{street1:2,street2:2},stops:2,pts:15000,days:11,len:'5:00–5:40',neu:'МЦК'},
  {id:7,n:'ИЗ ОБЛАСТИ (МЦД)',idx:16,segs:['street1','mcd','metro','street2','bc'],ev:[...RT41_STREET,...RT41_ST2,...RT41_BC,'controllers'],evN:{street1:2,street2:1,bc:1},scr:{mcd:1},stops:2,pts:21000,days:14,len:'5:40–6:20',neu:'МЦД, контролёры'},
  {id:8,n:'ЧЕРЕЗ ВЕСЬ ГОРОД',idx:19,segs:['street1','metro','mck','street2','bc'],ev:[...RT41_STREET,...RT41_ST2,...RT41_BC,'controllers'],evN:{street1:2,street2:2,bc:1},bus:1,transfer:1,stops:2,pts:28000,days:18,len:'6:30–7:00',neu:'всё сразу'} ];
// ← r41.js:29
const RT41_SCR={street1:1,metro:2,mck:2,mcd:2,street2:3,bc:3};
// ← r41.js:30
const RT41_SN=['ДОМ → МЕТРО','МЕТРО','МЕТРО → ОФИС'];
// ← r41.js:31
function rt41(id){ return ROUTES41.find(r=>r.id===id)||ROUTES41[0]; }
// ← r41.js:32
function rt41ByIdx(idx){ return ROUTES41.find(r=>r.idx===idx)||null; }
// ← r41.js:33
function rt41Scr(R,seg){ return (R&&R.scr&&R.scr[seg])||RT41_SCR[seg]||2; }
// ← r41.js:35
// ---------- сейв ----------
function rt41Init(s){ s=s||save; if(!s.routes||typeof s.routes!=='object'||Array.isArray(s.routes)) s.routes={};
  const r=s.routes; if(!Array.isArray(r.open)) r.open=[1]; r.open=[...new Set([1,...r.open.map(Number).filter(x=>x>=1&&x<=8)])].sort((a,b)=>a-b);
  if(!r.best||typeof r.best!=='object') r.best={}; if(!r.stars||typeof r.stars!=='object') r.stars={}; r.days=Math.max(0,r.days|0); if(!Array.isArray(r.seen)) r.seen=r.open.slice();
  if(!r.open.includes(r.cur|0)) r.cur=r.open[r.open.length-1]; if(!s.cut||typeof s.cut!=='object') s.cut={}; s.cut.line1=1; s.cut.line2=1; /* старые ролики «новая линия» в маршрутах не нужны */ s.career=Math.max(0,Math.floor(+s.career||0)); if(!Number.isFinite(s.career)) s.career=0;
  if(!s.mig5){ // одноразовая миграция со старой системы «станции/куски»
    const tb=s.tbest&&typeof s.tbest==='object'?Object.values(s.tbest).reduce((a,b)=>a+(+b||0),0):0; s.career=Math.max(s.career,tb|0); r.days=Math.max(r.days,s.dayN|0);
    const u=Array.isArray(s.unlocks4)?s.unlocks4:[]; const floor=u.includes('mcd')?7:u.includes('mck')?6:u.includes('bcgate')?5:u.includes('street2')?3:u.includes('street1')?2:1;
    for(const R of ROUTES41) if(R.id<=floor||s.career>=R.pts||r.days>=R.days) r.open.push(R.id); r.open=[...new Set(r.open)].sort((a,b)=>a-b); r.seen=r.open.slice(); r.cur=r.open[r.open.length-1];
    if(s.segSave&&!s.segSave.route) s.segSave=null; s.mig5=1; }
  return s; }
// ← r41.js:45
function rt41Sync(){ rt41Init(); const r=save.routes, add=[]; for(const R of ROUTES41) if(!r.open.includes(R.id)&&(save.career>=R.pts||r.days>=R.days)){ r.open.push(R.id); add.push(R); } r.open.sort((a,b)=>a-b); return add; }
// ← r41.js:46
function rt41Next(){ rt41Init(); const R=ROUTES41.find(R=>!save.routes.open.includes(R.id)); if(!R) return null; return {R,pts:Math.max(0,R.pts-save.career),days:Math.max(0,R.days-save.routes.days)}; }
// ← r41.js:47
function rt41NextLine(){ const n=rt41Next(); if(!n) return 'открыты все 8 маршрутов'; return 'до маршрута '+n.R.id+': ещё '+fmtN41(n.pts)+' очк. или '+n.days+' '+dn41(n.days); }
// ← r41.js:48
function fmtN41(v){ return String(v|0).replace(/\B(?=(\d{3})+(?!\d))/g,' '); }
// ← r41.js:49
function dn41(n){ n=Math.abs(n|0); const a=n%10,b=n%100; return a===1&&b!==11?'день':a>=2&&a<=4&&(b<12||b>14)?'дня':'дней'; }
// ← r41.js:50
HOOK.wrap('migrate4','route.r41_50',function(_m,s){ s=_m(s); try{ rt41Init(s); }catch(e){} return s; });
// ← r41.js:51
HOOK.wrap('mergeCloud4','route.r41_51',function(_mc,a,b){ const ca=a&&+a.career||0, cb=b&&+b.career||0, ra=a&&a.routes, rb=b&&b.routes; const r=_mc(a,b);
    try{ r.career=Math.max(ca,cb,r.career|0); if(rb&&Array.isArray(rb.open)){ r.routes.open=[...new Set([...r.routes.open,...rb.open.map(Number).filter(x=>x>=1&&x<=8)])].sort((x,y)=>x-y); r.routes.days=Math.max(r.routes.days|0,rb.days|0); for(const k in rb.best||{}) r.routes.best[k]=Math.max(r.routes.best[k]|0,rb.best[k]|0); for(const k in rb.stars||{}) r.routes.stars[k]=Math.max(r.routes.stars[k]|0,rb.stars[k]|0); } rt41Init(r); }catch(e){} return r; });
// ← r41.js:53
rt41Init(save);
// ← r41.js:53
store();
// ← r41.js:55
// ---------- открытия: фон по номеру дня + события/сегменты открытых маршрутов ----------
function rt41Bg(id){ const d=Math.max(save.dayN|0,(save.routes&&save.routes.days)|0); return id==='news'?d>=2:id==='weather'?d>=3:id==='weekdays'?d>=4:null; }
// ← r41.js:56
function rt41Feat(R){ const f=new Set([...R.segs,...R.ev]); if(R.segs.includes('bc')) f.add('bcgate'); if(R.id>=2) f.add('fork'); if(R.id>=4) f.add('taxi'); if(R.segs.includes('mcd')||R.segs.includes('mck')) f.add('controllers'); return f; }
// ← r41.js:57
HOOK.wrap('unl4','route.r41_57',function(_orig,id){ const b=rt41Bg(id); if(b!==null) return b; rt41Init(); return save.routes.open.some(r=>rt41Feat(rt41(r)).has(id)); },{replace:true,why:'A-14: полная замена из r41.js:57'});
// ← r41.js:58
HOOK.wrap('syncUnlocks4','route.r41_58',function(_orig){ return []; },{replace:true,why:'A-14: полная замена из r41.js:58'});
// ← r41.js:59
// старые «куски» больше не открываются (список unlocks4 не трогаем — откат на 4.0.x безопасен)
HOOK.wrap('nextUnlock4','route.r41_59',function(_orig){ const n=rt41Next(); return n?{id:'route'+n.R.id,n:'маршрут '+n.R.id+' «'+n.R.n+'»',thr:n.R.pts,left:n.pts,days:n.days}:null; },{replace:true,why:'A-14: полная замена из r41.js:59'});
// ← r41.js:60
HOOK.wrap('dayWeather','route.r41_60',function(_orig,d){ d=d||save.day; return d&&unl4('weather')?d.weather:'clear'; },{replace:true,why:'A-14: полная замена из r41.js:60'});
// ← r41.js:61
HOOK.wrap('lvOpen','route.r41_61',function(_orig,w,i){ return true; },{replace:true,why:'A-14: полная замена из r41.js:61'});
// ← r41.js:61
HOOK.wrap('lineOpen','route.r41_61',function(_orig,w){ return true; },{replace:true,why:'A-14: полная замена из r41.js:61'});
// ← r41.js:64
function planRoute2(day,R,env){ env=env||{}; const evLast=env.evLast||{}, dayN=env.dayN||0, idx=R.idx;
  const unl=id=>{ const b=rt41Bg(id); if(b!==null) return env.unl?!!env.unl(id):b; return rt41Feat(R).has(id); };
  const rng=routeRng(day,idx), type=day.type, wk=unl('weekdays'), wth=unl('weather')?day.weather:'clear';
  const mon=wk&&day.weekday===0, fri=wk&&day.weekday===4, wend=type==='weekend';
  const yest=k=>evLast[k]===dayN-1; let heavyDay=0;
  const ids=['home',...R.segs,'office'];
  const segs=ids.map(id=>{ const S=SEG4[id], play=id!=='home'&&id!=='office';
    const g={id,n:S.n,locked:false,impl:true,play,events:[],scr:play?rt41Scr(R,id):0};
    if(S.bud){ g.budget=Math.round(S.bud[0]+rng()*(S.bud[1]-S.bud[0])); }
    if(S.ev&&play){ const pool=S.ev.filter(k=>R.ev.includes(k)&&!yest(k)&&(!EV4[k].w||EV4[k].w.split(' ').includes(wth))&&!(EV4[k].nw&&EV4[k].nw.split(' ').includes(wth)));
      const cap=(R.evN&&R.evN[id]!=null?R.evN[id]:1), n=Math.min(pool.length,type==='short'||wend?Math.min(1,cap):cap);
      for(let i=0;i<n&&pool.length;i++){ const k=pool.splice(Math.floor(rng()*pool.length),1)[0]; if(EV4[k].heavy&&(g.events.some(e=>EV4[e.k].heavy)||heavyDay>=3)){ i--; continue; } if(EV4[k].heavy) heavyDay++; g.events.push({k,v:Math.floor(rng()*EV4[k].v)}); } }
    return g; });
  { const gb=segs.find(g=>g.id==='bc'); if(gb&&gb.play&&!gb.events.some(e=>e.k==='lift'||e.k==='stairs14')){ const k=rng()<.5?'lift':'stairs14'; gb.events.push({k,v:Math.floor(rng()*((EV4[k]&&EV4[k].v)||1))}); } } // БЦ: всегда турникет + лифт или лестница
  for(const g of segs) if(g.id==='mck'||g.id==='mcd'){ const pc=typeof m3CtlP==='function'?m3CtlP(g.id,wk?day.weekday:-1):.35; g.events=R.ev.includes('controllers')&&!wend&&rng()<pc?[{k:'controllers',v:Math.floor(rng()*2)}]:[]; }
  const p0=wend?.18:type==='short'?.2:type==='long'?.5:.35; const on={};
  for(const k of METRO_EV){ if(!evIntro(k,idx)) continue; if(k==='rain'){ on[k]=unl('weather')?wth==='rain':rng()<p0*.6; continue; } on[k]=!yest(k)&&rng()<p0; }
  if(R.id===1) for(const k in on) on[k]=false; // маршрут 1 — обучение: метро без событий
  if(mon&&R.id>1){ const hv=METRO_EV.filter(k=>EV4[k].heavy&&evIntro(k,idx)&&!on[k]&&!yest(k)&&k!=='transfer'); if(hv.length) on[hv[Math.floor(rng()*hv.length)]]=true; }
  on.transfer=!!R.transfer; if(!R.transfer){ on.musician=false; on.walkway=false; on.repairs=false; on.service=false; on.headon=false; }
  const zones=stationTrip(idx,k=>!!on[k]).filter(q=>R.transfer||q.title!=='ПЕРЕХОД НА ДРУГУЮ ЛИНИЮ');
  { const car=zones.find(q=>q.k==='car'); if(car) car.stops=R.stops; }
  const used=new Set(); let aftT=false; for(const q of zones){ for(const k of ['vend','detector','short','cols','gangway','terminal']) if(q[k]) used.add(k); if(q.k==='esc'&&q.mode==='stairs') used.add(aftT?'stairs2':'stairs'); if(q.k==='passage'){ if(q.title==='ПЕРЕХОД НА ДРУГУЮ ЛИНИЮ'){ used.add('transfer'); aftT=true; } if(q.flow==='headon') used.add('headon'); for(const f of q.feat) used.add(f==='kiosk'&&q.title!=='ПОДЗЕМНЫЙ ПЕРЕХОД'?'kioskp':f); } if(q.k==='exitz'&&q.rain) used.add('rain'); }
  const vars={}; for(const k of used) vars[k]=Math.floor(rng()*(EV4[k]?EV4[k].v:2));
  const crowdK=(wend?.6:1)*(mon?1.35:fri?.8:1)*(R.id===1?.8:R.id===2?.9:R.id>=8?1.15:R.id>=6?1.08:1);
  for(const q of zones){ if(q.crowd) q.crowd=Math.max(3,Math.round(q.crowd*crowdK*(1+((vars.cols||0)-.5)*.1)));
    if(q.k==='gate'){ q.qmin=Math.max(1,Math.round(q.qmin*crowdK)); q.qmax=Math.max(q.qmin+1,Math.round(q.qmax*crowdK)); }
    if(q.k==='car'&&!q.back){ if(type==='short'||wend){ q.stops=Math.max(1,q.stops-1); q.ride=Math.round(q.ride*(wend?.7:.8)); } else if(type==='long'){ q.stops+=1; q.ride=Math.round(q.ride*1.2); } }
    if(q.k==='plat'&&vars.short!==undefined&&q.short) q.openT=+(q.openT+(vars.short?.5:0)).toFixed(2); q.vars=vars; }
  const metro=segs.find(s=>s.id==='metro'); metro.events=[...used].map(k=>({k,v:vars[k]}));
  const kT=(mon?1.10:1)*({clear:1,rain:1.10,snow:1.15,fog:1.08}[wth]||1);
  metro.budget=tripBudget(zones,idx,kT); const others=segs.filter(g=>g.play&&g.id!=='metro'), T=Math.round(day.len*(mon?1.15:fri?.85:1));
  if(others.length){ const S=others.reduce((a,g)=>a+g.budget+8*g.events.length,0), f=Math.max(.6,Math.min(1.6,(T-metro.budget)/Math.max(1,S)));
    for(const g of others){ const B=SEG4[g.id].bud; g.budget=Math.round(Math.max(B[0]*.8,Math.min(B[1]*1.25,(g.budget+8*g.events.length)*f))); } }
  let total=segs.filter(g=>g.play).reduce((a,g)=>a+g.budget,0);
  for(const q of zones) q.seg=q.seg||'metro';
  const sg=id=>segs.find(g=>g.id===id); const s1=sg('street1'), s2=sg('street2');
  const pre=s1&&typeof streetZones==='function'?streetZones(s1,day,idx):[]; if(pre.length&&unl('fork')&&s1.events.length&&rng()<.45) pre[0].fork=1;
  const post=s2&&typeof streetZones==='function'?streetZones(s2,day,idx):[];
  const sx=segs.find(g=>g.id==='mck'||g.id==='mcd'), mid=sx&&typeof m3Zones==='function'?m3Zones(sx,day,idx):[];
  const sb=sg('bc'), bz=sb&&typeof bcZones==='function'?bcZones(sb,day,idx,post):[];
  for(const q of [...pre,...post,...bz]){ q.weather=q.weather||wth; q.crowdK=crowdK; }
  if(R.bus&&pre.length){ const bad=q=>q.ev==='accident'||q.ev==='crash'; let q=pre.find(q=>!bad(q)); if(!q){ q=pre[0]; q.ev=null; } q.busForce=1; } // ДТП перекрывает дорогу — автобус ставим на другой кусок улицы
  const all=R.segs.indexOf('mcd')>=0&&R.segs.indexOf('mcd')<R.segs.indexOf('metro')?[...pre,...mid,...zones,...post,...bz]:[...pre,...zones,...mid,...post,...bz];
  for(const q of all){ q.scr=rt41Scr(R,q.seg==='metro'?'metro':q.seg); }
  if(!wend&&all.length){ const add=(R.id<=2?6:0)+3*Math.max(0,all.length-12), tgt=balPar5(all,kT)+add, /* длинные маршруты: +3 с за каждый экран сверх 12 — бот укладывается в ~85% */ f=tgt/Math.max(1,total); for(const g of segs) if(g.play) g.budget=Math.round(g.budget*f); total=segs.filter(g=>g.play).reduce((a,g)=>a+g.budget,0); }
  return {total,target:T,segs,zones:all,kT:+kT.toFixed(3),soft:wend,rain:wth==='rain',crowdK:+crowdK.toFixed(2),events:[...used],trans:'metro',weather:wth,route:R.id}; }
// ← r41.js:111
HOOK.wrap('planRoute','route.r41_111',function(_planRoute41,day,idx,env){ const R=rt41ByIdx(idx); if(!R||(day&&day.type==='weekend')||(env&&env.raw)) return _planRoute41(day,idx,env); return planRoute2(day,R,env); },{replace:true,why:'A-14: ранний выход без оригинала, как в r41.js:111'});
// ← r41.js:113
// табло/старт: «станция» = маршрут игрока
HOOK.wrap('map4Idx','route.r41_113',function(_orig){ rt41Init(); return rt41(save.routes.cur).idx; },{replace:true,why:'A-14: полная замена из r41.js:113'});
// ← r41.js:114
if(typeof map4Def==='function') HOOK.wrap('map4Def','route.r41_114',function(_orig){ return map4Idx(); },{replace:true,why:'A-14: полная замена из r41.js:114'});
// ← r41.js:186
// при новом маршруте табло предлагает его (если игрок не в середине дня)
HOOK.wrap('toMap','route.r41_186',function(_tm,...__a){ const r0=_tm.apply(this,__a); try{ rt41Init(); const r=save.routes, nw=r.open.filter(id=>!r.seen.includes(id)); if(nw.length&&!(typeof segResumable==='function'&&segResumable())){ r.cur=nw[nw.length-1]; MAP5.msg={s:'НОВЫЙ МАРШРУТ: '+rt41(r.cur).n,t:6}; r.seen.push(...nw); store(); } }catch(e){} return r0; });
// @a14-legacy-end
