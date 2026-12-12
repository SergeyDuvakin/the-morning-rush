// ================= p_street.js — домен «улица и транспорт» (A-14, ТЗ v2.4) =================
// Домен: street — перекрёсток и поток машин (r412VcTick, _r413VcTickOnce, r413WindowClear, st4CarsTick/st4CarsDraw, SEV.light), автобус и остановка (st4TransInit/Tick/Draw, r414DrawBusStopSign), лёд и сугробы (tripPress, ZONES.street.update), столбы и вывески, рентген героя за машиной.
// Пункты ТЗ: A-14 (перенос живого кода из r41.js, r411.js, r412.js, r413.js, r414.js без изменения тел функций и порядка цепочек).
// Правило домена (A-04): только HOOK.* для глобальных функций — бывшие алиас-обёртки (константа-алиас + присваивание глобалу) стали
// HOOK.wrap(имя, '<домен>.<rфайл>_<строка>', function(<прежний алиас>, …){ прежнее тело }). Обёртки свойств объектов
// (ZONES.*, SEV.*, ACC.*, CUTS.*) остаются присваиванием свойства, как было. Где тело читало arguments — rest-параметр __a.
// Порядок блоков = порядок в старых файлах; домены A-14 подключаются сразу после tune.js и ДО p_events.js, поэтому
// цепочки (в т.ч. tripUpdate, startDay, tripFinish) те же по порядку: старые обёртки внутри, events/feel снаружи.
// Метка «← rXXX.js:N» — старое место (номера строк в карточках B…K ищите по имени функции, новое место — docs/ARCH_MAP.md).
// Мёртвый код (I-02…I-04) перенесён как есть: чистка — отдельными пунктами по «ок» Сергея.
'use strict';
P_MOD.street={items:['A-14'],file:'p_street.js',from:['r41.js','r411.js','r412.js','r413.js','r414.js']};
// @a14-legacy-begin — перенесённые тела без изменений: правила P_RULE (пустой catch, input.events.length=0) здесь не проверяются до I-02…I-04
// ← r41.js:116
// автобус на маршрутах 4 и 8: остановка на экране 1 всегда есть
HOOK.wrap('st4TransInit','street.r41_116',function(_ti,z){ _ti(z); if(z&&z.busForce&&!z.bus&&!z.yard&&!z.carsOff){ const x=Math.round(z.len*.45); z.bus={stop:x,st:'wait',bx:x-60,t:0}; } });
// ← r41.js:227
// ---------- маршруты 4 и 8: настоящий автобус до метро (вместо гэга «уехал»): подходишь к остановке → садишься → едешь до конца улицы ----------
HOOK.wrap('st4TransTick','street.r41_227',function(_bt,...__a){ let [z,dt]=__a; const B=z&&z.bus, h=G.hero; if(!(B&&z.busForce&&TR.mode==='trip'&&TR.route)) return _bt.apply(this,__a);
  if(B.st==='wait'){ B.t+=dt; if(B.t>12) B.t=0; /* ждёт героя, не уезжает */ if(Math.abs(h.x-B.stop)<60&&!h.stun){ B.st='ride'; B.bx=B.stop-50; B.v=0; B.rt=0; h.hide=true; h.noSolid=true; h.vx=0; h.vy=0; tev('r41_bus_board'); try{ SFX.doors(); pop('ПОЕХАЛИ НА АВТОБУСЕ!',h.x,h.y-56,'#ffd23f',9); }catch(e){} } return; }
  if(B.st==='ride'){ B.rt+=dt; B.v=Math.min(170,B.v+80*dt); B.bx+=B.v*dt; h.x=Math.round(B.bx+40); h.vx=0; const end=z.len-90; if(h.x>=end){ h.x=end; h.hide=false; h.noSolid=false; B.st='leave'; tev('r41_bus_off'); try{ pop('ВЫШЕЛ У МЕТРО',h.x,h.y-56,'#7af0a0',9); SFX.doors(); }catch(e){} } return; }
  return _bt.apply(this,__a); },{replace:true,why:'A-14: ранний выход без оригинала, как в r41.js:227'});
// ← r411.js:4
// ---------- 1) транспорт всегда непрозрачный; если герой за машиной — «рентген» героя поверх (полупрозрачный герой, а не машина) ----------
let VEH411=[];
// ← r411.js:5
function veh411(x,y,w,h){ VEH411.push({x,y,w,h}); }
// ← r411.js:6
function vehHeroXray411(){ const h=G.hero; if(!h||h.hide||!VEH411.length) return; const sx=Math.round(h.x-G.cam), sy=Math.round(h.y-(h.z||0)), hb={x:sx-8,y:sy-40,w:16,h:40};
  if(VEH411.some(v=>hb.x<v.x+v.w&&hb.x+hb.w>v.x&&hb.y<v.y+v.h&&hb.y+hb.h>v.y)){ ctx.save(); ctx.globalAlpha=.5; const r0=window.__ring; window.__ring=1; try{ drawActor(h); } finally{ window.__ring=r0; } ctx.restore(); R411.xray=(R411.xray|0)+1; } }
// ← r411.js:8
{ const S=ZONES.street, d0=S.draw; S.draw=function(z){ VEH411=[]; const r=d0.apply(this,arguments); try{ vehHeroXray411(); }catch(e){} return r; }; }
// ← r412.js:6

// ---------- 1) метро: третья плашка простенка (x 67..98) уходила под стойку (bx+83). Простенок: [СОН][КРЕДИТ] + чистая стена до стойки ----------
HOOK.wrap('car4Mods','street.r412_6',function(_m,...__a){ let [li]=__a; const m=_m.apply(this,__a); if(m&&!m.__r412){ m.__r412=1;
    for(const n of ['mi_wall_t','mi_wall_s']){ const s=m[n]; if(!s) continue; const [cv,c]=c4canvas(s.width,s.height); c.drawImage(s,0,0);
      const plate=c.getImageData(67,7,32,11); c.putImageData(plate,1,7); // СОН → на место первой плашки
      const wall=c.getImageData(0,7,1,11); for(let x=67;x<=98;x++) c.putImageData(wall,x,7); // освободить место у стойки
      m[n]=c4fresh(cv); } }
    return m; });
// ← r412.js:16

// ---------- 2) улица: столбы переднего плана поверх текста вывесок ----------
// Текст вывесок рисуется на верхнем канвасе tctx (над всеми пикселями мира) — столб «пропадал» за надписью.
// Запоминаем столбы кадра; надписи на табличках (wallSign) и вывески с глубиной перерисовываем: текст, затем сегмент столба поверх.
HOOK.wrap('render','street.r412_16',function(_r,...__a){ R412.fr++; R412.pl=null; return _r.apply(this,__a); });
// ← r412.js:17
HOOK.wrap('st4Poles','street.r412_17',function(_p,...__a){ let [z]=__a; const g=st4Geo(), c=G.cam*1.25, hx=Math.round(G.hero.x-G.cam), L=[];
    for(let x=-(Math.round(c)%170)+60;x<W+20;x+=170) L.push([x,Math.abs(x-hx)<14?.45:1]); R412.pl={fr:R412.fr,L,top:g.facadeB-78}; return _p.apply(this,__a); });
// ← r412.js:19
HOOK.wrap('wallSign','street.r412_19',function(_w,...__a){ let [x,y,w,h]=__a; const n=G.labels.length; const r=_w.apply(this,__a); if(G.labels.length>n&&G.scene==='trip'&&TR.z&&TR.z.k==='street'){ const l=G.labels[G.labels.length-1]; if(l[8]===undefined){ l[8]=Infinity; l.s412=1; } } return r; });
// ← r412.js:20
function r412PoleOver(l){ const P2=R412.pl; if(!P2||P2.fr!==R412.fr||G.scene!=='trip'||!TR.z||TR.z.k!=='street') return false;
  const hw=txtW(l[0],l[3])/2+1, hh=l[3]/2+2, lx=l[5]==='left'?l[1]+hw:l[5]==='right'?l[1]-hw:l[1], x0=lx-hw, x1=lx+hw, y0=l[2]-hh, y1=l[2]+hh;
  const hit=P2.L.filter(([x])=>x+3>x0&&x-2<x1&&y1>P2.top); if(!hit.length) return false;
  const o=(l[6]===undefined||l[6]===0)?'#1a1020':l[6]; txt(l[0],l[1],l[2],l[3],l[4],l[5]||'center',o,900,l[7]);
  const ya=Math.max(Math.floor(y0),P2.top), yb=Math.ceil(y1), S=SC; tctx.save(); tctx.setTransform(1,0,0,1,0,0);
  for(const [x,a] of hit){ tctx.globalAlpha=a; const R=(c,rx,w)=>{ tctx.fillStyle=c; tctx.fillRect(rx*S,ya*S,w*S,(yb-ya)*S); }; R(P.ink,x-2,5); R('#4a4a58',x-1,3); R('#6a6a7a',x-1,1); }
  tctx.restore(); R412.poleOver=(R412.poleOver|0)+1; return true; }
// ← r412.js:27
HOOK.wrap('labOcc','street.r412_27',function(_o,...__a){ let [l]=__a; if(l.s412||(l[8]!==undefined&&isFinite(l[8]))){ if(l.s412) return r412PoleOver(l); const occ=_o.apply(this,__a); if(occ) return true; return r412PoleOver(l); } return _o.apply(this,__a); },{replace:true,why:'A-14: ранний выход без оригинала, как в r412.js:27'});
// ← r412.js:30

// ---------- 3) снег: самокаты/остановка не на сугробах. Сугробы ставятся раньше (st4WeatherInit), транспорт — позже и сугробов не видел ----------
function r412DriftHit(z,x0,x1,pad=6){ return (z.drifts||[]).find(d=>x1>d.x-pad&&x0<d.x+d.w+pad); }
// ← r412.js:31
function r412DropDrift(z,d){ z.drifts=z.drifts.filter(q=>q!==d); const k=[d.x+3,d.top?z.y0-8:d.y0+3,d.x+d.w-3,d.top?d.y1-3:z.y1+8].join(','); z.solids=(z.solids||[]).filter(q=>q.join(',')!==k); }
// ← r412.js:32
HOOK.wrap('st4TransInit','street.r412_32',function(_t,...__a){ let [z]=__a; const r=_t.apply(this,__a); try{ if(z.drifts&&z.drifts.length){
    const busy=x=>[[z.cx,z.cw],[z.px,z.pw],[z.ax-140,280],[z.pcx-60,120]].some(q=>q[0]!==undefined&&!isNaN(q[0])&&x>q[0]-90&&x<q[0]+q[1]+90);
    for(const s of z.scoots||[]){ if(!r412DriftHit(z,s.x-8,s.x+8)) continue; const old=[s.x-6,z.y0-4,s.x+8,z.y0+3].join(','); let nx=null;
      for(let k=8;k<=260&&nx===null;k+=4) for(const dx of [k,-k]){ const x=s.x+dx; if(x<40||x>z.len-60||busy(x)||r412DriftHit(z,x-8,x+8)||(z.scoots.some(o=>o!==s&&Math.abs(o.x-x)<30))) continue; nx=x; break; }
      const i=z.solids.findIndex(q=>q.join(',')===old); if(nx===null){ s.dead=1; if(i>=0) z.solids.splice(i,1); continue; } s.x=nx; if(i>=0) z.solids[i]=[nx-6,z.y0-4,nx+8,z.y0+3]; R412.drMoved=(R412.drMoved|0)+1; }
    z.scoots=(z.scoots||[]).filter(s=>!s.dead);
    if(z.bus){ for(const d of [...z.drifts]) if(z.bus.stop+8>d.x-8&&z.bus.stop-8<d.x+d.w+8) r412DropDrift(z,d); }
    if(z.taxi){ /* такси на дороге — с сугробами не пересекается */ } } }catch(e){} return r; });
// ← r412.js:42

// ---------- 4) ТОЛКНУТЬ человека на льду → поскользнулся и упал (лежит 0.6 с, встаёт 0.35 с); −15 очков (половина скандала −30) ----------
R412.ICE_PTS=15;
// ← r412.js:43
function r412OnIce(z,e){ if(!z||z.ev!=='ice'||!z.ic) return null; const p=z.ic.find(p=>e.x>p.x&&e.x<p.x+p.w); return p&&Math.abs(e.y-p.sy)>5?p:null; }
// ← r412.js:44
HOOK.wrap('tripPress','street.r412_44',function(_tp,...__a){ let [k]=__a; const z=TR.z, h=G.hero; const ok=z&&z.k==='street'&&z.ev==='ice'&&k==='A'&&!z.ctxA&&!TR.smod&&h&&!TR.done&&!paused&&!(TR.next>0);
    const cd0=h&&h.shoveCd; const before=ok?z.npcs.filter(e=>!e.ghost&&!e.atl&&!e.scoot&&!e.slip412&&!(e.pin&&e.m>5)&&r412OnIce(z,e)).map(e=>[e,e.x,e.y]):[];
    const r=_tp.apply(this,__a);
    if(ok&&h.shoveCd!==cd0) for(const [e,x0,y0] of before){ if(Math.abs(e.x-x0)<.01&&Math.abs(e.y-y0)<.01) continue; // не задели
      e.slip412={t:0,x:e.x,y:e.y,d:h.face}; e.vx=0; e.vy=0; e.angry=true; tev('ice_push'); TR.icePush=(TR.icePush|0)+1; TR.score=(TR.score||0)-R412.ICE_PTS;
      pop('−'+R412.ICE_PTS+' · УРОНИЛ',e.x,e.y-52,'#ff8a8a',8,1.2); e.bub=0; /* реплика — когда встанет, чтобы не наезжать на «−15» */ try{ SFX.land(); }catch(_){ } shake(2); haptic('error'); }
    return r; }); __trip.press=k=>tripPress(k);
// ← r412.js:51
{ const S=ZONES.street, u0=S.update; S.update=function(z,dt){ const L=(z.npcs||[]).filter(e=>e.slip412); const r=u0.apply(this,arguments);
    for(const e of L){ const s=e.slip412; if(!TR.smod&&!paused) s.t+=dt; const k=Math.min(1,s.t/.18); e.x=s.x+s.d*Math.round(5*k*(2-k)); e.y=s.y; e.vx=0; e.vy=0; e.side411=0; e.wait411=0;
      if(s.t<.6){ if(e.st!=='down') e.set?e.set('down'):(e.st='down'); } else if(s.t<.95){ if(e.st!=='hurt') e.set?e.set('hurt'):(e.st='hurt'); }
      else { e.x=s.x+s.d*5; e.slip412=null; bubble(e,pick(['Ай! Скользко же!','Ты что творишь?!','Ой-ой-ой!']),1.4,P.red); e.set?e.set('idle'):(e.st='idle'); e.wait411=.5; } }
    return r; }; }
// ← r412.js:57
// НОВОЕ: карточка в стиле обучения (st4Modal id 'tut' — без таймера, 4.1.1)
STUT.ice[1]='На льду не дёргайся: резкий разворот — падение и −2 с. Толкнёшь человека на льду — упадёт: −15 очков. Песок безопасен.';
// ← r412.js:58
HOOK.wrap('st4TutCheck','street.r412_58',function(_c,...__a){ let [z]=__a; const had=!!(save.tut&&save.tut.st_ice), m0=TR.smod; const r=_c.apply(this,__a);
    if(z&&z.ev==='ice'&&TR.smod&&TR.smod!==m0&&TR.smod.id==='tut'){ save.tut.st_icepush=1; return r; }
    if(z&&z.ev==='ice'&&had&&!TR.smod&&!TR.stut&&!(save.tut&&save.tut.st_icepush)&&!window.__noTut&&TR.mode!=='learn'&&TR.mode!=='learn2'&&!z.tut412){ z.tut412=1; save.tut.st_icepush=1; try{ store(); }catch(e){}
      st4Modal({id:'tut',title:'НОВОЕ · ТОЛЧОК НА ЛЬДУ',text:'Толкнёшь человека на льду — поскользнётся и упадёт. Это −15 очков. Обходи людей по песку.',opts:[['ПОНЯТНО','#2aa860',()=>{ tev('stut_icepush'); }]]}); }
    return r; });
// ← r412.js:65

// R412T-BEGIN
const R412T={src:'data:image/png;base64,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',f:{"hatch:front":[0,0,25,22],"hatch:f15":[26,0,35,22],"hatch:f30":[62,0,44,22],"hatch:f45":[107,0,51,22],"hatch:f60":[159,0,53,22],"hatch:r60":[213,0,53,22],"hatch:r45":[267,0,51,22],"hatch:r30":[319,0,44,22],"hatch:r15":[364,0,35,22],"hatch:rear":[400,0,25,22],"sedan:front":[426,0,25,22],"sedan:f15":[452,0,37,22],"sedan:f30":[490,0,48,22],"sedan:f45":[539,0,56,22],"sedan:f60":[596,0,60,22],"sedan:r60":[657,0,60,22],"sedan:r45":[718,0,56,22],"sedan:r30":[775,0,48,22],"sedan:r15":[824,0,37,22],"sedan:rear":[862,0,25,22],"taxi:front":[888,0,25,25],"taxi:f15":[914,0,37,25],"taxi:f30":[952,0,48,25],"taxi:f45":[1001,0,56,25],"taxi:f60":[1058,0,60,25],"taxi:r60":[1119,0,60,25],"taxi:r45":[1180,0,56,25],"taxi:r30":[1237,0,48,25],"taxi:r15":[1286,0,37,25],"taxi:rear":[1324,0,25,25]}};
// ← r412.js:67
/* сгенерировано art_v4/turn412.py */
// R412T-END
R412T.img=new Image();
// ← r412.js:67
R412T.img.src=R412T.src;
// ← r412.js:67
R412T.K=['hatch','sedan','taxi'];
// ← r412.js:68
function r412TFr(mi,view){ const im=R412T.img; if(!im||!im.complete||!im.naturalWidth) return null; return R412T.f[R412T.K[mi]+':'+view]||null; }
// ← r412.js:71
// ---------- 5) перекрёсток: машины переулка — пиксель-арт в стиле атласа (спереди / сзади / 3⁄4 / сбоку из атласа),
// выезжают из переулка и поворачивают направо/налево в поток, или с дороги сворачивают в переулок. Без появления/исчезновения на виду. ----------
const R412C={M:[{spr:'car_hatch',c:'#c8302e',hi:'#d35958'},{spr:'car_sedan',c:'#e8e6ee',hi:'#f8f7fb',dk:'#b8b6c4'},{spr:'taxi',c:'#f0c020',hi:'#f3cd4d',taxi:1}],cache:{}};
// ← r412.js:72
function r412CarImg(mi,view){ const key=mi+view; if(R412C.cache[key]) return R412C.cache[key]; const m=R412C.M[mi], I='#120c18', G1='#1b1a1f', G2='#212025', T='#4a4752', dk=m.dk||shade(m.c,-.22), lit='#fff6c0', amb='#ffd23f', red='#ff4a4a', rdk='#a82a2a';
  const side=view==='qf'||view==='qr';
  if(side){ // 3⁄4: бок из атласа, сжатый ×0.72 (тот же стиль), + торец (перед/зад) сжатый до 13 px
    const r=ATL4.tr.f[m.spr], sw=Math.round(r[2]*.72), fw=13, Hh=Math.max(24,r[3]), [cv,c]=c4canvas(sw+fw-4,Hh); c.imageSmoothingEnabled=false; const face=r412CarImg(mi,view==='qf'?'front':'rear');
    if(view==='qf'){ c.drawImage(ATL4.tr.img,r[0],r[1],r[2],r[3],0,Hh-r[3],sw,r[3]); c.drawImage(face,0,11,24,13,sw-4,Hh-13,fw,13); }
    else { c.drawImage(ATL4.tr.img,r[0],r[1],r[2],r[3],fw-4,Hh-r[3],sw,r[3]); c.drawImage(face,0,11,24,13,0,Hh-13,fw,13); }
    return R412C.cache[key]=cv; }
  const [cv,c]=c4canvas(24,24), f=(col,x,y,w,h)=>{ c.fillStyle=col; c.fillRect(x,y,w,h); };
  if(!side){ const rear=view==='rear';
    if(m.taxi){ f(I,8,0,8,4); f(amb,9,1,6,2); }
    f(I,4,3,16,9); f(m.c,5,4,14,1); f(G1,5,5,14,6); f(G2,6,6,12,4); if(!rear){ f(T,7,6,3,1); f(T,6,7,2,1); } else { f(T,14,6,3,1); }
    f(I,1,9,3,3); f(m.c,2,10,1,1); f(I,20,9,3,3); f(m.c,21,10,1,1);
    f(I,0,11,24,9); f(m.c,1,12,22,7); f(m.hi,1,12,22,1); f(dk,1,17,22,2);
    if(!rear){ f(lit,2,13,4,2); f(amb,2,14,4,1); f(lit,18,13,4,2); f(amb,18,14,4,1); f(G2,8,13,8,3); f(T,8,14,8,1); }
    else { f(red,2,13,4,2); f(rdk,2,14,4,1); f(red,18,13,4,2); f(rdk,18,14,4,1); f(dk,7,13,10,1); }
    if(m.taxi){ for(let i=0;i<11;i++) if(i%2) f(I,1+i*2,16,2,1); }
    f('#e8e4d8',9,17,6,2); f(T,1,19,22,1); f(I,1,20,5,3); f('#302e35',2,20,3,2); f(I,18,20,5,3); f('#302e35',19,20,3,2); }
  return R412C.cache[key]=cv; }
// ← r412.js:90
function r412K(y){ const g=st4Geo(); return y>=g.facadeB?1:clamp(.55+.45*(y-(g.facadeB-42))/42,.55,1); }
// ← r412.js:91
function r412DrawView(mi,view,cx,base,k,flip){ const F=r412TFr(mi,view), img=F?R412T.img:r412CarImg(mi,view==='f30'||view==='f60'?'qf':view==='r30'||view==='r60'?'qr':view), IW=F?F[2]:img.width, IH=F?F[3]:img.height, w=Math.max(1,Math.round(IW*k)), h=Math.max(1,Math.round(IH*k)), x=Math.round(cx-w/2), y=Math.round(base-h+1);
  ctx.fillStyle='rgba(10,6,20,.3)'; ctx.fillRect(x+Math.round(2*k),Math.round(base-1),w-Math.round(4*k),Math.max(1,Math.round(3*k)));
  const di=(X,Y)=>F?ctx.drawImage(img,F[0],F[1],F[2],F[3],X,Y,w,h):ctx.drawImage(img,X,Y,w,h);
  if(flip){ ctx.save(); ctx.translate(x+w,y); ctx.scale(-1,1); di(0,0); ctx.restore(); } else di(x,y); veh411(x,y,w,h); }
// ← r412.js:95
function r412DrawSide(mi,d,cx,base){ const m=R412C.M[mi], r=ATL4.tr&&ATL4.tr.f[m.spr]; if(!r) return; const lx=cx-r[2]/2, sx=Math.round(lx-G.cam), y=base-r[3]+Math.round(Math.sin(G.t*9+lx*.1)*.5);
  ctx.fillStyle='rgba(10,6,20,.3)'; ctx.fillRect(sx+3,base-2,r[2]-6,3); atlDraw(ctx,'tr',m.spr,sx,y,d<0); veh411(sx,y,r[2],r[3]); }
// ← r412.js:97
function r412Lane(d){ const g=st4Geo(); return d>0?g.farY:g.carY; }
// ← r412.js:98
function r412SideW(mi){ const r=ATL4.tr&&ATL4.tr.f[R412C.M[mi].spr]; return r?r[2]:56; }
// ← r412.js:100
// кто занимает полосу d около x (машины потока и наши на дороге)
function r412LaneBusy(z,d,x,back=170,fwd=50){ for(const q of z.cars||[]){ if(q.dir!==d) continue; const c=q.x+(q.w||60)/2, rel=(c-x)*d; if(q.brake412&&((d>0?q.x+(q.w||60):q.x)-x)*d<-30) continue; /* стоит в очереди позади — не угроза */ if(rel>-back&&rel<fwd) return true; }
  for(const q of z.vc) if((q.ph==='min'&&!q.wt412||q.ph==='tin'||q.ph==='tout')&&q.d===d){ /* ждущий у переулка (стоит) не мешает выезду — иначе взаимная блокировка */ const rel=(q.x-x)*d; if(rel>-back&&rel<fwd+20) return true; } return false; }
// ← r412.js:102
{ const L=SEV.light, u0=L.update;
  L.update=function(z,dt){ const keep=z.vc; z.vc=[]; const vt=z.vcT; z.vcT=99; u0.call(this,z,dt); z.vc=keep; z.vcT=vt; r412VcTick(z,dt); };
  L.drawCars=function(z,front){ const h=G.hero, g=st4Geo(); ctx.save(); ctx.beginPath(); ctx.rect(-50,g.facadeB-42,W+100,H); ctx.clip();
    for(const q of [...z.vc].sort((a,b)=>a.y-b.y)){ if(q.ph!=='down'&&q.ph!=='up') continue; if((q.y>h.y)!==front) continue; const sx=q.x-G.cam, k=r412K(q.y); r412DrawView(q.mi,q.ph==='down'?'front':'rear',sx,Math.round(q.y),k,false); if(q.hk>0) st4Honk(h,q.x,Math.round(q.y-26)); }
    ctx.restore(); }; }
// ← r412.js:108
// ракурс по курсу машины на дуге: 0° — к нам/от нас, 90° — вдоль дороги; ближайший из 0/15/30/45/60/90
function r412TurnView(q){ const deg=(q.th||0)*180/Math.PI, a=q.ph==='tout'?deg:90-deg, n=a<7.5?0:a<22.5?1:a<37.5?2:a<52.5?3:a<75?4:5;
  return (q.ph==='tout'?['front','f15','f30','f45','f60','side']:['rear','r15','r30','r45','r60','side'])[n]; }
// ← r412.js:110
function r412VcDrawRoad(z,far){ if(!z||z.ev!=='light'||!z.vc) return; for(const q of z.vc){ if(q.ph==='down'||q.ph==='up') continue; const lane=q.ph==='tout'?q.d:q.d; if((lane>0)!==far) continue; const sx=q.x-G.cam, y=Math.round(q.y);
    if(q.ph==='min') r412DrawSide(q.mi,q.d,q.x,y);
    else if(q.ph==='tout'||q.ph==='tin'){ const v=r412TurnView(q); if(v==='side') r412DrawSide(q.mi,q.d,q.x,y); else r412DrawView(q.mi,v,sx,y,r412K(q.y),q.d<0&&v!=='front'&&v!=='rear'); }
    if(q.hk>0) st4Honk(G.hero,q.x,y-28); } }
// ← r412.js:114
HOOK.wrap('st4CarsDraw','street.r412_114',function(_cd,...__a){ let [z]=__a; try{ r412VcDrawRoad(z,true); }catch(e){} const r=_cd.apply(this,__a); try{ r412VcDrawRoad(z,false); }catch(e){} return r; });
// ← r412.js:116
// поток: разгон машин, вывернувших из переулка; задние не проезжают сквозь стоящих/медленных (тормозят)
HOOK.wrap('st4CarsTick','street.r412_116',function(_ct,...__a){ let [z,dt]=__a; const r=_ct.apply(this,__a); if(!z||z.ev!=='light'||!z.vc) return r;
    for(const q of z.cars){ if(q.vt412){ q.v=Math.min(q.vt412,q.v+70*dt); if(q.v>=q.vt412) q.vt412=0; } }
    for(const d of [1,-1]){ const obs=[...z.cars.filter(q=>q.dir===d).map(q=>({a:q.x,b:q.x+(q.w||60),q})),...z.vc.filter(q=>(q.ph==='min'||q.ph==='tin'||q.ph==='tout')&&(q.d===d||(q.ph!=='min'&&Math.abs(q.y-r412Lane(d))<12))).map(q=>{ const w=r412SideW(q.mi); return {a:q.x-w/2,b:q.x+w/2,v:q}; })]; /* машина, пересекающая полосу в повороте, — тоже препятствие */
      obs.sort((A,B)=>d>0?B.b-A.b:A.a-B.a); // от головы колонны к хвосту
      for(let i=1;i<obs.length;i++){ const A=obs[i-1], B=obs[i]; if(!B.q) continue; const q=B.q, w=q.w||60; B.q.brake412=0;
        if(d>0&&B.b>A.a-10){ q.x=A.a-10-w; q.brake=1; q.brake412=1; B.a=q.x; B.b=q.x+w; } else if(d<0&&B.a<A.b+10){ q.x=A.b+10; q.brake=1; q.brake412=1; B.a=q.x; B.b=q.x+w; } else if(q.brake412===0&&q.brake===1&&!q.spl) q.brake=0; } }
    return r; });
// ← r412.js:123
function r412VcTick(z,dt){ const h=G.hero, g=st4Geo(), cx=z.cx, CW=z.cw, vx=cx+CW/2, stopY=z.y0-9, L=SEV.light, pedGreen=z.v!==1&&L.green(z), yTop=g.facadeB-42, yRoad=g.roadY+2;
  // спавн: 60% — из переулка (выезд), 40% — с дороги в переулок
  z.vcT412=(z.vcT412===undefined?.4:z.vcT412)-dt;
  if(z.vcT412<=0&&z.vc.length<3){ const mi=Math.floor(Math.random()*R412C.M.length); if(Math.random()<.6) z.vc.push({ph:'down',mi,x:vx-12*r412K(yTop),y:yTop,v:z.v===1?48:72,d:Math.random()<.5?1:-1,hk:0});
    else { const d=Math.random()<.5?1:-1, x=d>0?G.cam-50:G.cam+W+50; if(!r412LaneBusy(z,d,x,80,120)) z.vc.push({ph:'min',mi,d,x,y:r412Lane(d),v:100,hk:0}); }
    z.vcT412=z.v===1?rnd(2.2,4):rnd(1.4,2.2); }
  for(const q of z.vc){ if(!q.ph){ q.ph='down'; q.mi=q.mi|0; q.d=q.d||1; } q.hk=Math.max(0,(q.hk||0)-dt); }
  const D=z.vc.filter(q=>q.ph==='down').sort((a,b)=>b.y-a.y), U=z.vc.filter(q=>q.ph==='up').sort((a,b)=>a.y-b.y), busyTurn=z.vc.some(q=>q.ph==='tin'||q.ph==='tout');
  // вниз по переулку: стоп-линия на зелёный для пешеходов, дистанция, уступить потоку перед поворотом
  for(let i=0;i<D.length;i++){ const q=D[i], ahead=D[i-1]; let lim=(pedGreen&&q.y<=stopY+1)?stopY:yRoad;
    if(ahead) lim=Math.min(lim,ahead.y-26*r412K(ahead.y)); if(z.vc.some(o=>o.ph==='tout'&&o.t<.6)) lim=Math.min(lim,g.roadY-2);
    const near=Math.abs(h.x-q.x)<20&&h.y>q.y-2&&h.y-q.y<34; if(near&&z.v===1&&q.y<z.y0) lim=Math.min(lim,q.y);
    const y0=q.y; q.y=Math.min(q.y+q.v*dt,Math.max(q.y,lim)); q.mv=(q.y-y0)/Math.max(dt,1e-4); q.x=vx-12*r412K(q.y);
    if(q.y>=yRoad-.01){ const tx=vx+q.d*30; if(!r412LaneBusy(z,q.d,tx,190,60)&&!z.vc.some(o=>o.ph==='tin')&&!(q.d<0&&r412LaneBusy(z,1,vx,190,60))){ q.ph='tout'; q.t=0; q.xs=q.x; q.ys=q.y; q.xe=vx+q.d*30; q.ye=r412Lane(q.d); } } }
  // с дороги: подъезд к переулку, ждать зелёный для машин и свободный переулок
  for(const q of z.vc.filter(q=>q.ph==='min')){ const w=r412SideW(q.mi), xs=vx+12-q.d*44, dist=(xs-q.x)*q.d; const canGo=!pedGreen&&!D.some(o=>o.y>stopY+4)&&!busyTurn&&!(q.d<0&&r412LaneBusy(z,1,vx+12,150,70)); /* из ближней полосы — через дальнюю: она должна быть свободна */
    const vT=dist<110?Math.max(28,dist*.9):100; q.v+=(vT-q.v)*Math.min(1,dt*3); let nx=q.x+q.d*q.v*dt; if(!canGo&&(xs-nx)*q.d<0) nx=xs; q.x=nx; q.mv=q.v; q.wt412=!canGo&&Math.abs(xs-q.x)<3;
    if(canGo&&(xs-q.x)*q.d<=1){ q.ph='tin'; q.t=0; q.xs=q.x; q.ys=q.y; q.xe=vx+12; q.ye=yRoad; } }
  // повороты (четверть дуги, 0.7 с)
  for(const q of z.vc.filter(q=>q.ph==='tout'||q.ph==='tin')){ q.t=Math.min(1,q.t+dt/R412.TURN_T); const e=q.ph==='tout'?1-Math.cos(q.t*Math.PI/2):.5-.5*Math.cos(q.t*Math.PI), th=e*Math.PI/2; q.th=th;
    if(q.ph==='tout'){ q.x=q.xs+(q.xe-q.xs)*(1-Math.cos(th)); q.y=q.ys+(q.ye-q.ys)*Math.sin(th); }
    else { q.x=q.xs+(q.xe-q.xs)*Math.sin(th); q.y=q.ys+(q.ye-q.ys)*(1-Math.cos(th)); }
    if(q.t>=1){ if(q.ph==='tout'){ const m=R412C.M[q.mi], w=r412SideW(q.mi); const vx0=Math.min(120,Math.abs(q.xe-q.xs)*Math.PI*Math.PI/4/R412.TURN_T); z.cars.push({spr:m.spr,dir:q.d,x:q.xe-w/2,v:Math.max(45,vx0),vt412:rnd(90,130),w,from412:1}); q.dead=1; tev('light_merge'); }
      else { q.ph='up'; q.v=14; } } }
  // вверх по переулку: уходит за гребень (обрезка по верху переулка)
  for(let i=0;i<U.length;i++){ const q=U[i]; q.v=Math.min(58,q.v+50*dt); const y0=q.y; q.y-=q.v*r412K(q.y)*dt; q.mv=(y0-q.y)/Math.max(dt,1e-4); q.x=vx+12*r412K(q.y); if(q.y<yTop-2) q.dead=1; }
  // гудок/сбило — как раньше, только движущаяся машина на тротуаре
  for(const q of z.vc){ if(q.dead||(q.ph!=='down'&&q.ph!=='up'&&q.ph!=='tin'&&q.ph!=='tout')) continue; if(!(q.mv>5)) continue;
    const near=Math.abs(h.x-q.x)<20&&((q.ph==='up')?(h.y<q.y+2&&q.y-h.y<34):(h.y>q.y-2&&h.y-q.y<34));
    if(near&&!q.hk&&Math.abs(h.y-q.y)<26){ q.hk=1.2; st4Beep(); tev('honk'); }
    if(!h.stun&&Math.abs(h.x-q.x)<16&&Math.abs(h.y-q.y)<6&&q.y>z.y0-4&&q.y<z.y1+6){ tev('light_hit'); penalize(3,'honk'); TR.nerves=Math.max(0,TR.nerves-5); h.x=Math.min(h.x,cx)-40+20; h.x=Math.max(8,h.x); h.stun=.45; h.set('hurt'); SFX.hurt(); shake(2); haptic('error'); pop('−3 с',h.x,h.y-52,'#ff8a8a',8); say('БИИП! На красный нельзя — откинуло назад',2,'#ffd23f'); } }
  z.vc=z.vc.filter(q=>!q.dead&&!(q.ph==='min'&&(q.d>0?q.x>G.cam+W+120:q.x<G.cam-120))); }
// ← r413.js:143

// ========== раздел 3: поворот у перехода без наложений + A1/A2 поток/автобус/такси ==========
R413.GAP=56;
// ← r413.js:144
// мин. дистанция между машинами одной полосы (бампер–бампер)
R413.RES_PAD=12;
// ← r413.js:145
R413.SPAWN_GAP=220;
// ← r413.js:146
R413.MOUTH_GAP=14;
// ← r413.js:147
// px: низ анфаса в переулке выше верха машины на farY (farY-roadY≈18, спрайт~24)
R413.MOUTH_X=70;
// ← r413.js:149
// полуширина рта по x от центра переулка
function r413TurnW(q){
  if(!q) return 56;
  if(q.ph==='tout'||q.ph==='tin'){
    const v=r412TurnView(q);
    if(v==='side') return r412SideW(q.mi);
    const F=r412TFr(q.mi,v); return Math.round((F?F[2]:24)*r412K(q.y));
  }
  if(q.ph==='min') return r412SideW(q.mi);
  return Math.round(24*r412K(q.y||0));
}
// ← r413.js:159
function r413CarBox(q){
  // поток
  if(q.spr){ const w=q.w||60, g=st4Geo(), y=q.dir>0?g.farY:g.carY; return {a:q.x,b:q.x+w,y,dir:q.dir,q}; }
  const w=r413TurnW(q), y=q.y|0; return {a:q.x-w/2,b:q.x+w/2,y,dir:q.d,q};
}
// ← r413.js:164
function r413MaxTurnW(mi){
  let m=r412SideW(mi);
  for(const v of ['front','f15','f30','f45','f60','rear','r15','r30','r45','r60']){ const F=r412TFr(mi,v); if(F) m=Math.max(m,F[2]); }
  return m;
}
// ← r413.js:170
// прогноз: свободно ли окно на дугу T+0.3 с
function r413WindowClear(z,q,T){
  const g=st4Geo(), vx=z.cx+z.cw/2, wMax=r413MaxTurnW(q.mi);
  const xs=q.x, xe=vx+q.d*30, x0=Math.min(xs,xe)-wMax/2, x1=Math.max(xs,xe)+wMax/2;
  const lanes=q.d<0?[1,-1]:[q.d]; // выезд налево пересекает дальнюю
  const horizon=T+0.3;
  for(const d of lanes){
    for(const c of z.cars||[]){
      if(c.dir!==d) continue;
      const w=c.w||60, v=c.v||100;
      // прогноз положения переднего бампера
      const front0=d>0?c.x+w:c.x, front1=front0+d*v*horizon;
      const a=Math.min(front0,front1)-w, b=Math.max(front0,front1);
      if(b>x0-R413.RES_PAD&&a<x1+R413.RES_PAD) return false;
    }
    // уже стоящие/ездящие vc в полосе
    for(const o of z.vc||[]){
      if(o===q) continue;
      if(o.ph==='min'&&o.d===d&&!o.wt412){ const w=r412SideW(o.mi); if(o.x+w/2>x0-20&&o.x-w/2<x1+20) return false; }
      if((o.ph==='tout'||o.ph==='tin')&&o.d===d) return false;
    }
  }
  return true;
}
// ← r413.js:193
function r413SetRes(z,q){
  const wMax=r413MaxTurnW(q.mi), vx=z.cx+z.cw/2;
  const xs=q.xs!=null?q.xs:q.x, xe=q.xe!=null?q.xe:vx+q.d*30;
  z.turnRes412={x0:Math.min(xs,xe)-wMax/2,x1:Math.max(xs,xe)+wMax/2,lanes:q.d<0?[1,-1]:[q.d],until:G.t+R412.TURN_T+0.05,d:q.d,q};
}
// ← r413.js:198
function r413ClearRes(z){ if(z.turnRes412&&(!z.vc||!z.vc.some(q=>q.ph==='tout'||q.ph==='tin'))) z.turnRes412=null; }
// ← r413.js:199
function r413MouthY(g){ return g.roadY-R413.MOUTH_GAP; }
// ← r413.js:201
/** дальняя полоса пересекает рот переулка по x? */
function r413MouthFarBusy(z,pad){
  pad=pad==null?R413.MOUTH_X:pad; const mid=z.cx+z.cw/2, a=mid-pad, b=mid+pad;
  for(const c of z.cars||[]){ if(c.dir<=0||c.spl) continue; const ca=c.x, cb=c.x+(c.w||60); if(Math.min(cb,b)-Math.max(ca,a)>2) return true; }
  return false;
}
// ← r413.js:207
/** экранный AABB анфаса (низ = y) и боковой машины потока */
function r413MouthVisOverlap(z,q,c){
  const g=st4Geo(); if(c.dir<=0||c.spl) return 0;
  const k=r412K(q.y), h=Math.round(24*k), top=q.y-h+1, bot=q.y;
  const r=ATL4.tr&&ATL4.tr.f[c.spr], ch=r?r[3]:26, cTop=g.farY-ch, cBot=g.farY;
  const yOv=Math.min(bot,cBot)-Math.max(top,cTop); if(yOv<=0) return 0;
  const w=Math.round(24*k), xa=q.x-w/2, xb=q.x+w/2, ca=c.x, cb=c.x+(c.w||60);
  const xOv=Math.min(xb,cb)-Math.max(xa,ca); return xOv>0&&yOv>0?Math.min(xOv,yOv):0;
}
// ← r413.js:217

// --- усиленный tick перекрёстка: окно перед tout, резерв, подшаги dt ---
const _r412VcTick=r412VcTick;
// ← r413.js:218
HOOK.wrap('r412VcTick','street.r413_218',function(_orig,z,dt){
  // подшаги при большом dt
  const maxStep=1/30; let left=dt;
  while(left>1e-6){ const s=Math.min(left,maxStep); _r413VcTickOnce(z,s); left-=s; }
},{replace:true,why:'A-14: полная замена из r413.js:218'});
// ← r413.js:223
function _r413VcTickOnce(z,dt){
  const h=G.hero, g=st4Geo(), cx=z.cx, CW=z.cw, vx=cx+CW/2, stopY=z.y0-9, L=SEV.light, pedGreen=z.v!==1&&L.green(z), yTop=g.facadeB-42, yRoad=g.roadY+2;
  z.vcT412=(z.vcT412===undefined?.4:z.vcT412)-dt;
  if(z.vcT412<=0&&z.vc.length<3){ const mi=Math.floor(Math.random()*R412C.M.length); if(Math.random()<.6) z.vc.push({ph:'down',mi,x:vx-12*r412K(yTop),y:yTop,v:z.v===1?48:72,d:Math.random()<.5?1:-1,hk:0});
    else { const d=Math.random()<.5?1:-1, x=d>0?G.cam-50:G.cam+W+50; if(!r412LaneBusy(z,d,x,80,120)) z.vc.push({ph:'min',mi,d,x,y:r412Lane(d),v:100,hk:0}); }
    z.vcT412=z.v===1?rnd(2.2,4):rnd(1.4,2.2); }
  for(const q of z.vc){ if(!q.ph){ q.ph='down'; q.mi=q.mi|0; q.d=q.d||1; } q.hk=Math.max(0,(q.hk||0)-dt); }
  const D=z.vc.filter(q=>q.ph==='down').sort((a,b)=>b.y-a.y), U=z.vc.filter(q=>q.ph==='up').sort((a,b)=>a.y-b.y), busyTurn=z.vc.some(q=>q.ph==='tin'||q.ph==='tout');
  const mouthY=r413MouthY(g), farAtMouth=r413MouthFarBusy(z);
  for(let i=0;i<D.length;i++){ const q=D[i], ahead=D[i-1];
    // по умолчанию держимся выше рта: спрайт анфаса не пересекается с крышей far-lane
    let lim=(pedGreen&&q.y<=stopY+1)?stopY:mouthY;
    if(ahead) lim=Math.min(lim,ahead.y-30*r412K(ahead.y));
    const turning=z.vc.find(o=>o.ph==='tout'||o.ph==='tin');
    if(turning) lim=Math.min(lim, Math.min(stopY+2, turning.y-34*r412K(turning.y)));
    const near=Math.abs(h.x-q.x)<20&&h.y>q.y-2&&h.y-q.y<34; if(near&&z.v===1&&q.y<z.y0) lim=Math.min(lim,q.y);
    // у hold-линии ждём окно; к yRoad подъезжаем только когда рот свободен
    if(q.y>=mouthY-2&&!busyTurn){
      const blocked=!r413WindowClear(z,q,R412.TURN_T)||r412LaneBusy(z,q.d,vx+q.d*30,190,60)||z.vc.some(o=>o.ph==='tin')||(q.d<0&&r412LaneBusy(z,1,vx,190,60))||farAtMouth;
      if(blocked){ lim=Math.min(lim,mouthY); q.waitWin413=1; }
      else { q.waitWin413=0; lim=yRoad; }
    }
    const y0=q.y;
    if(q.y>lim) q.y=Math.max(lim,q.y-90*dt);
    else q.y=Math.min(q.y+q.v*dt,lim);
    q.mv=(q.y-y0)/Math.max(dt,1e-4); q.x=vx-12*r412K(q.y);
    if(q.y>=yRoad-.01&&!q.waitWin413&&!turning&&!farAtMouth){ const tx=vx+q.d*30; if(!r412LaneBusy(z,q.d,tx,190,60)&&!z.vc.some(o=>o.ph==='tin')&&!(q.d<0&&r412LaneBusy(z,1,vx,190,60))&&r413WindowClear(z,q,R412.TURN_T)){ q.ph='tout'; q.t=0; q.xs=q.x; q.ys=q.y; q.xe=vx+q.d*30; q.ye=r412Lane(q.d); r413SetRes(z,q); } } }
  for(const q of z.vc.filter(q=>q.ph==='min')){ const w=r412SideW(q.mi), xs=vx+12-q.d*44, dist=(xs-q.x)*q.d;
    const winOk=r413WindowClear(z,Object.assign({},q,{d:q.d}),R412.TURN_T);
    const canGo=!pedGreen&&!D.some(o=>o.y>stopY+4)&&!busyTurn&&!(q.d<0&&r412LaneBusy(z,1,vx+12,150,70))&&winOk;
    const vT=dist<110?Math.max(28,dist*.9):100; q.v+=(vT-q.v)*Math.min(1,dt*3);
    // не врезаемся в поток своей полосы (и в другие min) — учитываем уже начатое наложение
    let maxX=null;
    const consider=(stop)=>{ if(maxX==null||(q.d>0?stop<maxX:stop>maxX)) maxX=stop; };
    for(const c of z.cars||[]){ if(c.dir!==q.d||c.spl) continue;
      const ca=c.x, cb=c.x+(c.w||60), ma=q.x-w/2, mb=q.x+w/2;
      const clear=q.d>0?ca-mb:ma-cb; // >0 — зазор впереди
      if(clear<R413.GAP+80&&clear>-w-4) consider(q.d>0?ca-R413.GAP:cb+R413.GAP); }
    for(const o of z.vc){ if(o===q||o.ph!=='min'||o.d!==q.d) continue;
      const ow=r412SideW(o.mi), oa=o.x-ow/2, ob=o.x+ow/2, ma=q.x-w/2, mb=q.x+w/2;
      const clear=q.d>0?oa-mb:ma-ob; if(clear<R413.GAP+80&&clear>-ow-4) consider(q.d>0?oa-R413.GAP:ob+R413.GAP); }
    let nx=q.x+q.d*q.v*dt;
    if(maxX!=null){ const front=q.d>0?nx+w/2:nx-w/2; if((maxX-front)*q.d<0){ nx=q.d>0?maxX-w/2:maxX+w/2; q.v=Math.max(0,q.v-260*dt); } }
    // жёсткая сепарация, если всё ещё пересекаемся
    for(const c of z.cars||[]){ if(c.dir!==q.d||c.spl) continue;
      const ca=c.x, cb=c.x+(c.w||60), ma=nx-w/2, mb=nx+w/2; if(Math.min(mb,cb)-Math.max(ma,ca)<=2) continue;
      nx=q.d>0?ca-R413.GAP-w/2:cb+R413.GAP+w/2; q.v=0; }
    if(!canGo&&(xs-nx)*q.d<0) nx=xs; q.x=nx; q.mv=q.v; q.wt412=!canGo&&Math.abs(xs-q.x)<3; q.waitWin413=!winOk&&Math.abs(xs-q.x)<8;
    if(canGo&&(xs-q.x)*q.d<=1){ q.ph='tin'; q.t=0; q.xs=q.x; q.ys=q.y; q.xe=vx+12; q.ye=yRoad; r413SetRes(z,q); } }
  for(const q of z.vc.filter(q=>q.ph==='tout'||q.ph==='tin')){ q.t=Math.min(1,q.t+dt/R412.TURN_T); const e=q.ph==='tout'?1-Math.cos(q.t*Math.PI/2):.5-.5*Math.cos(q.t*Math.PI), th=e*Math.PI/2; q.th=th;
    if(q.ph==='tout'){ q.x=q.xs+(q.xe-q.xs)*(1-Math.cos(th)); q.y=q.ys+(q.ye-q.ys)*Math.sin(th); }
    else { q.x=q.xs+(q.xe-q.xs)*Math.sin(th); q.y=q.ys+(q.ye-q.ys)*(1-Math.cos(th)); }
    if(z.turnRes412&&z.turnRes412.q===q){ const w=r413TurnW(q); z.turnRes412.x0=Math.min(z.turnRes412.x0,q.x-w/2); z.turnRes412.x1=Math.max(z.turnRes412.x1,q.x+w/2); }
    if(q.t>=1){ if(q.ph==='tout'){ const m=R412C.M[q.mi], w=r412SideW(q.mi); const vx0=Math.min(120,Math.abs(q.xe-q.xs)*Math.PI*Math.PI/4/R412.TURN_T); z.cars.push({spr:m.spr,dir:q.d,x:q.xe-w/2,v:Math.max(45,vx0),vt412:rnd(90,130),w,from412:1}); q.dead=1; tev('light_merge'); }
      else { q.ph='up'; q.v=14; } if(z.turnRes412&&z.turnRes412.q===q) z.turnRes412=null; } }
  for(let i=0;i<U.length;i++){ const q=U[i]; q.v=Math.min(58,q.v+50*dt); const y0=q.y; q.y-=q.v*r412K(q.y)*dt; q.mv=(y0-q.y)/Math.max(dt,1e-4); q.x=vx+12*r412K(q.y); if(q.y<yTop-2) q.dead=1; }
  for(const q of z.vc){ if(q.dead||(q.ph!=='down'&&q.ph!=='up'&&q.ph!=='tin'&&q.ph!=='tout')) continue; if(!(q.mv>5)) continue;
    const near=Math.abs(h.x-q.x)<20&&((q.ph==='up')?(h.y<q.y+2&&q.y-h.y<34):(h.y>q.y-2&&h.y-q.y<34));
    if(near&&!q.hk&&Math.abs(h.y-q.y)<26){ q.hk=1.2; st4Beep(); tev('honk'); }
    if(!h.stun&&Math.abs(h.x-q.x)<16&&Math.abs(h.y-q.y)<6&&q.y>z.y0-4&&q.y<z.y1+6){ tev('light_hit'); penalize(3,'honk'); TR.nerves=Math.max(0,TR.nerves-5); h.x=Math.min(h.x,cx)-40+20; h.x=Math.max(8,h.x); h.stun=.45; h.set('hurt'); SFX.hurt(); shake(2); haptic('error'); pop('−3 с',h.x,h.y-52,'#ff8a8a',8); say('БИИП! На красный нельзя — откинуло назад',2,'#ffd23f'); } }
  z.vc=z.vc.filter(q=>!q.dead&&!(q.ph==='min'&&(q.d>0?q.x>G.cam+W+120:q.x<G.cam-120)));
  for(const q of z.vc){ if(q.ph!=='min') continue; const w=r412SideW(q.mi);
    for(const c of z.cars||[]){ if(c.dir!==q.d||c.spl) continue;
      const ca=c.x, cb=c.x+(c.w||60), ma=q.x-w/2, mb=q.x+w/2;
      if(Math.min(mb,cb)-Math.max(ma,ca)<=2) continue;
      // min уступает потоку вперёд: если поток впереди по направлению — откат min; иначе сдвиг потока назад
      const carAhead=q.d>0?ca>=q.x:cb<=q.x;
      if(carAhead){ q.x=q.d>0?ca-R413.GAP-w/2:cb+R413.GAP+w/2; q.v=0; }
      else { c.x=q.d>0?ma-R413.GAP-(c.w||60):mb+R413.GAP; c.v=Math.min(c.v||0,16); c.brake=1; c.brake412=1; }
    }
  }
  r413ClearRes(z);
}
// ← r413.js:298

// поворотник у ждущей окно машины (2 px #ffb43a, 2 Гц)
{ const _draw=r412VcDrawRoad;
  // replaced below by depth-aware draw
}
// ← r413.js:303

// --- поток: дистанция на ВСЕХ улицах + резерв + автобус/такси; плавное торможение ---
HOOK.wrap('st4CarsTick','street.r413_304',function(_ct,...__a){ let [z,dt]=__a;
    // базовая логика спавна без движения — вызовем оригинал, потом поправим
    // Чтобы оригинал не двигал «сквозь», сначала применим свой спавн-гард через флаг
    const cars0=(z.cars||[]).slice();
    const r=_ct.apply(this,__a);
    if(!z||z.carsOff) return r;
    const g=st4Geo();
    // ускорение after-merge
    for(const q of z.cars){ if(q.vt412){ q.v=Math.min(q.vt412,q.v+70*dt); if(q.v>=q.vt412) q.vt412=0; } }
    // собрать препятствия по полосам: поток + vc на дуге/полосе + автобус + такси
    function staticObs(d){
      const o=[];
      if(d>0){ // дальняя полоса: автобус (ждёт или уезжает) и такси
        if(z.bus){ const r=ATL4.tr&&ATL4.tr.f.bus_ext; const w=r?r[2]:130; o.push({a:z.bus.bx,b:z.bus.bx+w,static:1}); }
        if(z.taxi){ const r=ATL4.tr&&ATL4.tr.f.taxi; const w=r?r[2]:60; o.push({a:z.taxi.x,b:z.taxi.x+w,static:1}); }
        // рот переулка: если анфас уже у hold-линии — поток дальней не лезет под него по x
        if(z.ev==='light'&&z.cx!=null&&(z.vc||[]).some(q=>q.ph==='down'&&q.y>=r413MouthY(st4Geo())-2)){
          const mid=z.cx+z.cw/2; o.push({a:mid-R413.MOUTH_X,b:mid+R413.MOUTH_X,static:1,mouth:1});
        }
      }
      const R=z.turnRes412;
      if(R&&R.lanes.includes(d)&&G.t<R.until) o.push({a:R.x0-R413.RES_PAD,b:R.x1+R413.RES_PAD,static:1,res:1});
      for(const q of z.vc||[]){
        if(q.ph==='min'&&q.d===d){ const w=r412SideW(q.mi); o.push({a:q.x-w/2,b:q.x+w/2,static:1}); }
        if((q.ph==='tout'||q.ph==='tin')){
          const laneY=r412Lane(d);
          if(q.d===d||Math.abs(q.y-laneY)<28||(q.d<0&&d===1)){ const w=r413TurnW(q); o.push({a:q.x-w/2,b:q.x+w/2,static:1}); }
        }
      }
      return o;
    }
    for(const d of [1,-1]){
      const lane=z.cars.filter(q=>q.dir===d&&!q.spl);
      lane.sort((a,b)=>d>0?(b.x-a.x):(a.x-b.x)); // голова колонны первой
      const extras=staticObs(d);
      for(let i=0;i<lane.length;i++){
        const q=lane[i], w=q.w||60;
        // цель — либо бампер впереди идущей, либо ближайший static впереди
        let limit=null; // x, до которого можно подъехать передним бампером
        if(i>0){ const lead=lane[i-1], lw=lead.w||60; limit=d>0?lead.x-R413.GAP:lead.x+lw+R413.GAP; }
        for(const e of extras){
          // препятствие впереди ИЛИ уже перекрыто (ещё не проехали хвост)
          if(d>0){ if(e.b>q.x&&(limit==null||e.a-R413.GAP<limit)) limit=e.a-R413.GAP; }
          else { if(e.a<q.x+w&&(limit==null||e.b+R413.GAP>limit)) limit=e.b+R413.GAP; }
        }
        q.brake412=0; q.brake=0;
        if(limit!=null){
          const front=d>0?q.x+w:q.x;
          const gap=d>0?limit-front:front-limit;
          if(gap<R413.GAP+40){ // тормозим плавно
            const want=Math.max(0, gap*1.2);
            if(q.v>want) q.v=Math.max(want, q.v-260*dt);
            q.brake=1; q.brake412=1;
            // не телепортируем — только поджимаем если сильно врезались
            if(gap<0){ if(d>0) q.x=limit-w; else q.x=limit; }
          }
        }
      }
    }
    // спавн: если новая машина слишком близко к резерву или к хвосту — отодвинуть/убрать
    for(const q of z.cars){
      if(cars0.includes(q)) continue; // новая
      const d=q.dir, R=z.turnRes412;
      if(R&&R.lanes.includes(d)){
        const front=d>0?q.x+(q.w||60):q.x;
        const dist=d>0?R.x0-front:front-R.x1;
        if(dist<R413.SPAWN_GAP&&dist>-80){ q.dead413=1; }
      }
      // к хвосту своей полосы
      for(const o of z.cars){ if(o===q||o.dir!==d||o.spl) continue;
        const gap=d>0?(q.x-(o.x+(o.w||60))):(o.x-(q.x+(q.w||60)));
        if(Math.abs((d>0?q.x:q.x)-(d>0?o.x:o.x))<10) continue;
        if(gap>=0&&gap<R413.GAP){ q.dead413=1; break; }
      }
    }
    z.cars=z.cars.filter(q=>!q.dead413);
    return r;
  });
// ← r413.js:385

// --- отрисовка: единый проход по y (глубина) для потока + дуг vc ---
function r413DrawBlinker(q,sx,y){
  if(!(q.waitWin413||q.wt412)) return;
  if(Math.floor(G.t*4)%2){ ctx.fillStyle='#ffb43a'; ctx.fillRect(Math.round(sx+(q.d>0?r413TurnW(q)/2-3:-r413TurnW(q)/2)),Math.round(y-6),2,2); }
}
// ← r413.js:389
HOOK.wrap('st4CarsDraw','street.r413_390',function(_cd,...__a){ let [z]=__a;
    if(!z||z.carsOff||!atlOk('tr')) return _cd.apply(this,__a);
    const g=st4Geo(), items=[], light=z.ev==='light'&&z.vc&&z.vc.length;
    // поток
    for(const q of z.cars||[]){ const r=ATL4.tr.f[q.spr]; if(!r) continue; const far=q.dir>0||q.spl, base=far?g.farY:g.carY;
      items.push({y:base,draw:()=>{ const sx=Math.round(q.x-G.cam), y=base-r[3]+Math.round(Math.sin(G.t*9+q.x*.1)*.5);
        if(sx<-r[2]-4||sx>W+4) return; ctx.fillStyle='rgba(10,6,20,.3)'; ctx.fillRect(sx+3,base-2,r[2]-6,3); atlDraw(ctx,'tr',q.spr,sx,y,q.dir<0); veh411(sx,y,r[2],r[3]);
        if(q.brake){ ctx.fillStyle='#ff3a3a'; ctx.fillRect(q.dir>0?sx:sx+r[2]-2,y+r[3]-12,2,2); } }}); }
    // vc на дороге (min/tout/tin) — только light
    if(light) for(const q of z.vc){ if(q.ph==='down'||q.ph==='up') continue;
      items.push({y:q.y,draw:()=>{ const sx=q.x-G.cam, y=Math.round(q.y);
        if(q.ph==='min'){ r412DrawSide(q.mi,q.d,q.x,y); r413DrawBlinker(q,sx,y); }
        else { const v=r412TurnView(q); if(v==='side') r412DrawSide(q.mi,q.d,q.x,y); else r412DrawView(q.mi,v,sx,y,r412K(q.y),q.d<0&&v!=='front'&&v!=='rear'); }
        if(q.hk>0) st4Honk(G.hero,q.x,y-28); }}); }
    // автобус и такси в общем проходе по y
    if(z.bus){ const B=z.bus, r=ATL4.tr.f.bus_ext; if(r){ const nm=B.st==='wait'?'bus_ext_open':'bus_ext';
      items.push({y:g.farY,trans:1,draw:()=>{ const bx=Math.round(B.bx-G.cam), by=g.farY-r[3]; atlDraw(ctx,'tr',nm,bx,by,false); veh411(bx,by,r[2],r[3]); }}); } }
    if(z.taxi){ const r=ATL4.tr.f.taxi; if(r) items.push({y:g.farY,trans:1,draw:()=>{ const sx=Math.round(z.taxi.x-G.cam); atlDraw(ctx,'tr','taxi',sx,g.farY-r[3],true); veh411(sx,g.farY-r[3],r[2],r[3]);
      if(Math.floor(G.t*2)%2){ ctx.fillStyle='#3aff7a'; ctx.fillRect(sx+28,g.carY-6-r[3]-2,3,2); } }}); }
    items.sort((a,b)=>a.y-b.y||0);
    z._r413DrewTrans=1;
    for(const it of items) it.draw();
    if(z.weather==='rain'){ for(const q of z.cars||[]){ const r=ATL4.tr.f[q.spr]; if(!r) continue; const far=q.dir>0||q.spl, base=far?g.farY:g.carY, sx=Math.round(q.x-G.cam);
      ctx.fillStyle='rgba(170,210,255,.8)'; const wx=q.dir>0?sx+6:sx+r[2]-6; for(let k=0;k<4;k++){ const ph=(G.t*6+k*.25+q.x*.01)%1; ctx.fillRect(Math.round(wx-q.dir*ph*12),Math.round(base-2-Math.sin(ph*3.14)*6),1,1); } } }
  },{replace:true,why:'A-14: ранний выход без оригинала, как в r413.js:390'});
  // столбик остановки — здесь; кузов автобуса/такси уже в CarsDraw
  
  HOOK.wrap('st4TransDraw','street.r413_417',function(_td,...__a){ let [z,layer]=__a;
    if(layer==='front'&&z&&z._r413DrewTrans){
      z._r413DrewTrans=0;
      const g=st4Geo(), c=G.cam, B=z.bus;
      if(B){ const sx=Math.round(B.stop-c);
        ctx.fillStyle=P.ink; ctx.fillRect(sx-1,g.curbY-40,3,40); ctx.fillStyle='#5a5a68'; ctx.fillRect(sx,g.curbY-39,1,39);
        ctx.fillStyle=P.ink; ctx.fillRect(sx-7,g.curbY-50,15,12); ctx.fillStyle='#ffd23f'; ctx.fillRect(sx-6,g.curbY-49,13,10);
        ctx.fillStyle=P.ink; ctx.fillRect(sx-4,g.curbY-47,9,5); ctx.fillStyle='#ffd23f'; ctx.fillRect(sx-3,g.curbY-46,2,2); ctx.fillRect(sx+2,g.curbY-46,2,2);
        ctx.fillStyle=P.ink; ctx.fillRect(sx-4,g.curbY-42,2,1); ctx.fillRect(sx+3,g.curbY-42,2,1); }
      return;
    }
    return _td.apply(this,__a);
  },{replace:true,why:'A-14: ранний выход без оригинала, как в r413.js:417'});
// ← r413.js:436

// на обычных улицах (не light) — та же дистанция потока уже в нашем st4CarsTick (работает для всех).
// Спавн-гард от резерва на non-light не нужен.

// визуальный зазор: анфас у рта рисуем чуть выше, если AABB ещё цепляет far-lane
{ const L=SEV.light, _dc=L.drawCars;
  L.drawCars=function(z,front){
    const g=st4Geo(), saved=[];
    for(const q of z.vc||[]){
      if(q.ph!=='down'&&q.ph!=='up') continue;
      let bias=0;
      if(q.ph==='down'&&q.y>r413MouthY(g)-6){
        for(const c of z.cars||[]){ const ov=r413MouthVisOverlap(z,q,c); if(ov>0) bias=Math.max(bias, Math.min(10, ov+2)); }
      }
      if(bias){ saved.push([q,q.y]); q._drawY413=q.y-bias; q.y=q._drawY413; }
    }
    const r=_dc.apply(this,arguments);
    for(const [q,y] of saved){ q.y=y; delete q._drawY413; }
    return r;
  };
}
// ← r413.js:452
window.__r413.turn={w:r413TurnW,box:r413CarBox,window:r413WindowClear,GAP:R413.GAP,mouthY:r413MouthY,mouthFar:r413MouthFarBusy,mouthVis:r413MouthVisOverlap,MOUTH_GAP:R413.MOUTH_GAP};
// ← r414.js:15

// ---------- 1) автобусный знак: столбик + отдельная читаемая табличка «А», без пересечения с фонарями ----------
function r414LampXs(){ const c=G.cam*1.25, xs=[]; for(let x=-(Math.round(c)%170)+60;x<W+20;x+=170) xs.push(x); return xs; }
// ← r414.js:16
function r414ClearOfLamps(sx, prefer){
  const lamps=r414LampXs(), cands=[];
  for(const d of [prefer,0,14,-14,22,-22,30,-30,40,-40]) cands.push(sx+d);
  let best=sx+prefer, bestScore=-1e9;
  for(const t of cands){
    let md=999; for(const L of lamps) md=Math.min(md,Math.abs(L-t));
    // табличка ~15 px, фонарь ~5: нужно ≥12
    const score=md*20 - Math.abs(t-(sx+prefer))*2 - Math.abs(t-sx);
    if(md>=12 && score>bestScore){ bestScore=score; best=t; }
  }
  return Math.round(best);
}
// ← r414.js:28
function r414DrawBusStopSign(z){
  const B=z&&z.bus; if(!B) return;
  const g=st4Geo(), c=G.cam, pole=Math.round(B.stop-c);
  // столбик остановки (тонкий, без таблички на нём)
  ctx.fillStyle=P.ink; ctx.fillRect(pole-1,g.curbY-36,3,36);
  ctx.fillStyle='#6a6a78'; ctx.fillRect(pole,g.curbY-35,1,35);
  // табличка рядом: жёлтый квадрат с буквой «А» (автобус), на коротком кронштейне
  const prefer=(B.bx!==undefined && B.bx+40<B.stop)?-16:16; // от кузова автобуса в сторону тротуара/свободы
  const sx=r414ClearOfLamps(pole, prefer);
  const top=g.curbY-52;
  // кронштейн от столба к табличке
  const x0=Math.min(pole,sx), x1=Math.max(pole,sx);
  ctx.fillStyle=P.ink; ctx.fillRect(x0,top+6,x1-x0+1,2);
  // отдельная ножка таблички, если далеко от столба
  if(Math.abs(sx-pole)>3){ ctx.fillStyle=P.ink; ctx.fillRect(sx-1,top+8,3,g.curbY-(top+8)); ctx.fillStyle='#6a6a78'; ctx.fillRect(sx,top+9,1,g.curbY-(top+9)); }
  // жёлтая табличка с обводкой и буквой А
  ctx.fillStyle=P.ink; ctx.fillRect(sx-9,top-1,19,15);
  ctx.fillStyle='#ffd23f'; ctx.fillRect(sx-8,top,17,13);
  // буква А (пиксельная, читаемая)
  ctx.fillStyle=P.ink;
  ctx.fillRect(sx-4,top+2,2,9); ctx.fillRect(sx+3,top+2,2,9); // стойки
  ctx.fillRect(sx-3,top+2,7,2); // верх
  ctx.fillRect(sx-2,top+6,5,2); // перекладина
}
// ← r414.js:53
HOOK.wrap('st4TransDraw','street.r414_54',function(_td,...__a){ let [z,layer]=__a;
    // r413: при _r413DrewTrans рисует старый знак и выходит — подменяем на наш
    if(layer==='front'&&z&&z._r413DrewTrans){ z._r413DrewTrans=0; r414DrawBusStopSign(z); return; }
    const r=_td.apply(this,__a);
    // без флага r413 (или старый путь): поверх дорисуем читаемый знак
    if(layer==='front'&&z&&z.bus) r414DrawBusStopSign(z);
    return r;
  },{replace:true,why:'A-14: ранний выход без оригинала, как в r414.js:54'});
// ← r414.js:65

// при спавне остановки — чуть отодвинуть stop от ближайшего фонаря по миру (грубо)
HOOK.wrap('st4TransInit','street.r414_66',function(_ti,...__a){ let [z]=__a;
    _ti.apply(this,__a);
    if(!z.bus) return;
    // фонари в экранных координатах зависят от cam; ставим stop с шагом, отличным от 170-сетки фасада
    // сдвигаем stop на ±18 от круглых «фонарных» якорей мира (каждые 136 ≈ 170/1.25)
    const step=136, a=((z.bus.stop%step)+step)%step;
    if(a<20||a>step-20) z.bus.stop+=28;
  });
// @a14-legacy-end
