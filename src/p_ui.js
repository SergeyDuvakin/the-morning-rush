// ================= p_ui.js — домен «экраны и интерфейс» (A-14, ТЗ v2.4) =================
// Домен: ui — табло маршрутов и карточка дня (m5Picker, m5Card, m5Strip3, m5Menu «МЕНЮ», m5ChangeChip «СМЕНИТЬ», m5Dims, m5DrawRoute, drawMap), HUD поездки (tripHUD, goalText, say), подсказки и раскладка подписей (drawTrip), меню «учебник по главам» (drawTitle, r413*), сцена депо, тексты подсказок.
// Пункты ТЗ: A-14 (перенос живого кода из r41.js, r411.js, r412.js, r413.js, r414.js без изменения тел функций и порядка цепочек).
// Правило домена (A-04): только HOOK.* для глобальных функций — бывшие алиас-обёртки (константа-алиас + присваивание глобалу) стали
// HOOK.wrap(имя, '<домен>.<rфайл>_<строка>', function(<прежний алиас>, …){ прежнее тело }). Обёртки свойств объектов
// (ZONES.*, SEV.*, ACC.*, CUTS.*) остаются присваиванием свойства, как было. Где тело читало arguments — rest-параметр __a.
// Порядок блоков = порядок в старых файлах; домены A-14 подключаются сразу после tune.js и ДО p_events.js, поэтому
// цепочки (в т.ч. tripUpdate, startDay, tripFinish) те же по порядку: старые обёртки внутри, events/feel снаружи.
// Метка «← rXXX.js:N» — старое место (номера строк в карточках B…K ищите по имени функции, новое место — docs/ARCH_MAP.md).
// Мёртвый код (I-02…I-04) перенесён как есть: чистка — отдельными пунктами по «ок» Сергея.
'use strict';
P_MOD.ui={items:['A-14'],file:'p_ui.js',from:['r41.js','r411.js','r412.js','r413.js','r414.js']};
// @a14-legacy-begin — перенесённые тела без изменений: правила P_RULE (пустой catch, input.events.length=0) здесь не проверяются до I-02…I-04
// ← r41.js:3
function wrap41(s,w,f){ const ws=s.split(' '), L=[]; let cur=''; for(const x of ws){ const t=cur?cur+' '+x:x; if(txtW(t,f)<=w) cur=t; else { if(!cur) return null; L.push(cur); cur=x; if(txtW(cur,f)>w) return null; } } if(cur) L.push(cur); return L; }
// ← r41.js:6
// ================= R41 (v4.1.0): правки «парящих» персонажей + полные маршруты =================
// ---------- депо: герой сидит на скамейке на полу депо (раньше — в пустоте), под поездами рельсы ----------
CUTS.depot.draw=(t,c)=>{ ctx.fillStyle='#14101c'; ctx.fillRect(0,0,W,H); const fy=Math.round(H*.8);
  for(let i=0;i<3;i++){ const y=Math.round(H*.3+i*34), x0=Math.round(-20+i*30-t*10); ctx.fillStyle='#3a4a5a'; ctx.fillRect(x0,y,Math.round(W*.8),24); ctx.fillStyle='#ffe9a830'; for(let x=0;x<W*.8;x+=24) ctx.fillRect(x0+6+x,y+4,14,8);
    ctx.fillStyle='#1a1a22'; ctx.fillRect(x0+10,y+24,8,4); ctx.fillRect(Math.round(x0+W*.8-18),y+24,8,4); ctx.fillStyle='#5a5a66'; ctx.fillRect(0,y+28,W,2); ctx.fillStyle='#2a2430'; for(let x=(i*7)%16;x<W;x+=16) ctx.fillRect(x,y+30,6,2); }
  ctx.fillStyle='#2a2a34'; ctx.fillRect(0,fy,W,H-fy); ctx.fillStyle=P.ink; ctx.fillRect(0,fy,W,2); ctx.fillStyle='#e8c020'; ctx.fillRect(0,fy+3,W,2); ctx.fillStyle='#22222a'; for(let x=0;x<W;x+=40) ctx.fillRect(x,fy+6,1,H-fy-6);
  // скамейка: сиденье на высоте ~ колена, ножки на полу
  const hx=Math.round(W*.5), sc=1.2, seat=Math.round(fy+16-18*sc), bw=Math.round(70*sc);
  ctx.fillStyle=P.ink; ctx.fillRect(hx-bw/2-1,seat-1,bw+2,6); ctx.fillStyle='#8a5a3a'; ctx.fillRect(hx-bw/2,seat,bw,4); ctx.fillStyle=P.ink; ctx.fillRect(hx-bw/2+4,seat+5,3,fy+16-seat-5); ctx.fillRect(hx+bw/2-7,seat+5,3,fy+16-seat-5);
  ctx.fillRect(hx-bw/2,seat-16,bw,2); ctx.fillStyle='#6a4a2a'; ctx.fillRect(hx-bw/2,seat-14,bw,3);
  spr(heroSpec(heroId),'sit',0,'ko',hx,Math.round(seat+9*sc),false,sc); R41.depot={seat,fy,hx};
  G.labels.push(['Z z z',W*.5+24,seat-48,10,'#9cf']); G.labels.push(['УЕХАЛ В ДЕПО',W/2,H*.12,15,'#9cf']); sub('Проснулся от тишины. Механик: «Ты кто?»'); };
// ← r41.js:127
// ---------- ТАБЛО (map5): шапка маршрута, «СМЕНИТЬ», полоса 3 экранов, выбор маршрута ----------
function m5R41(plan){ return plan&&plan.route&&!plan.wk?rt41(plan.route):null; }
// ← r41.js:128
function m5RouteBadge(cx,cy,k,n,r){ disc(ctx,cx,cy,r+k,r+k,P.ink); disc(ctx,cx,cy,r,r,'#2aa860'); disc(ctx,cx-Math.round(r*.3),cy-Math.round(r*.3),Math.max(1,Math.round(r*.3)),Math.max(1,Math.round(r*.3)),'#5ad888'); G.labels.push([String(n),cx-txtW(String(n),m5fs(10,k))/2,cy+.5,m5fs(10,k),'#fff','left',null]); }
// ← r41.js:129
function m5ChangeChip(pl,hy,k,pad){ const fs=m5fs(10,k), s='СМЕНИТЬ ▾', cw=Math.round(txtW(s,fs)+10*k), ch=Math.round(Math.max(9*k,Math.min(12*k,fs*1.6))), x=Math.round(pl.ix+pl.iw-pad-cw), y=Math.round(hy-ch/2);
  m5Box(x,y,cw,ch,'#e8dcc4',k); ctx.fillStyle='#fffaf0'; ctx.fillRect(x,y,cw,k); m5Lab(s,x+5*k,hy+.5,fs,'#4a3a5a','left','chip');
  const hb=Math.max(28*DPR/SC,ch); buttons.push({x:x-2*k,y:Math.round(hy-hb/2),w:cw+4*k,h:Math.round(hb),id:'routes',cb:()=>{ m5Sheet(true); SFX.ui(); }}); R41.chip={x,y,w:cw,h:ch}; return x; }
// ← r41.js:132
function fmtT41(s){ s=Math.max(0,Math.round(s)); return Math.floor(s/60)+':'+String(s%60).padStart(2,'0'); }
// ← r41.js:133
function rt41CurScr(plan){ const st=typeof m5Start==='function'?m5Start(plan):null; if(!st) return 1; const R=rt41(plan.route); return rt41Scr(R,st); }
// ← r41.js:134
function m5Strip3(RT,N,plan,k,lowL,pl,axL,axR,D){ const R=rt41(plan.route), cur=rt41CurScr(plan), res=typeof segResumable==='function'&&segResumable();
  // x-диапазоны экранов по рёбрам маршрута
  const rng={1:[1e9,-1e9],2:[1e9,-1e9],3:[1e9,-1e9]}, bud={1:0,2:0,3:0};
  for(const g of RT.G){ const sg=g.seg; if(!sg||!sg.scr) continue; const a=N[g.a].x, b=N[g.b].x, r=rng[sg.scr]; r[0]=Math.min(r[0],a); r[1]=Math.max(r[1],b); }
  for(const g of plan.segs||[]) if(g.play&&g.scr) bud[g.scr]+=g.budget||0;
  let prev=axL-D.rl; for(const i of [1,2,3]){ const r=rng[i]; if(r[0]>r[1]){ r[0]=prev; r[1]=prev; } r[0]=Math.max(r[0],prev); prev=r[1]; } rng[1][0]=axL-D.rl; rng[3][1]=axR+D.rl;
  const spare=pl.iy+pl.ih-4*k-lowL, h=Math.round(Math.min(13*k,Math.max(8*k,spare-6*k))); if(spare<h+2*k){ R41.strip=null; return; }
  const sY=Math.round(lowL+Math.min(spare/2,(spare+h)/2-h/2+k)), fs=m5fs(11,k), fsT=m5fs(10,k); R41.strip={tabs:[],y:sY-h/2,h};
  const metro=(plan.zones||[]).filter(z=>(z.k==='car'||z.k==='mtrain')&&(z.scr||2)===2).reduce((a,z)=>a+(z.stops||1),0);
  for(const i of [1,2,3]){ const a=Math.round(rng[i][0]+(i>1?k:0)), b=Math.round(rng[i][1]-(i<3?k:0)), w=b-a; if(w<10*k) continue; const done=res&&i<cur, on=i===cur;
    m5Box(a,sY-h/2,w,h,on?'#2aa860':done?'#bfe6b0':'#efe6d2',k); if(on){ ctx.fillStyle='#5ad888'; ctx.fillRect(a,sY-h/2,w,k); }
    const ccx=a+Math.round(h/2)+k, r=Math.max(3*k,Math.round(h*.32)); disc(ctx,ccx,sY,r+k,r+k,P.ink); disc(ctx,ccx,sY,r,r,on?'#fff':done?'#2aa860':'#8a7a9a'); m5Lab(done?'✓':String(i),ccx-txtW(done?'✓':String(i),fsT)/2,sY+.5,fsT,on?'#1f6a3a':'#fff','left','strip');
    const tx=ccx+r+3*k, tw=b-3*k-tx, tm='≈'+fmtT41(bud[i]); const full=[RT41_SN[i-1]+(i===2&&metro?' · '+metro+' ост.':''),RT41_SN[i-1],['ДОМ→М','МЕТРО','→ОФИС'][i-1]];
    let showT=txtW(tm,fsT)+txtW(full[1],fs)+5*k<=tw, lab=full.find(s=>txtW(s,fs)+(showT?txtW(tm,fsT)+5*k:0)<=tw); if(!lab){ showT=false; lab=full.find(s=>txtW(s,fs)<=tw)||''; }
    if(lab) m5Lab(lab,tx,sY+.5,fs,on?'#fff':'#3a2a48','left','strip'); if(showT) m5Lab(tm,b-3*k-txtW(tm,fsT),sY+.5,fsT,on?'#d8ffe0':'#7a6a5a','left','strip');
    ctx.fillStyle=on?'#2aa860':'#c8bca4'; ctx.fillRect(Math.round((a+b)/2),Math.round(sY-h/2-4*k),k,3*k); R41.strip.tabs.push({i,a,b,lab,on,done}); } }
// ← r41.js:150
function m5GoalTxt(RT,res){ if(!m5R41(dayPlanCached41())) return null; if(res){ const sc=rt41CurScr(dayPlanCached41()); return ['ПРОДОЛЖИ ПОЕЗДКУ','экран '+sc+' из 3 → ОФИС к 09:00']; } return ['ЗАДАЧА ДНЯ','дом → офис к 09:00']; }
// ← r41.js:151
function dayPlanCached41(){ return (MAP5.rt&&MAP5.rt.plan)||(typeof dayPlan==='function'?dayPlan(map4Idx()):null); }
// ← r41.js:152
function rt41Reorder(RT,plan){ const R=rt41(plan.route); if(!R||RT.wk) return RT; let N=RT.N.slice(), G=RT.G.map(g=>Object.assign({},g));
  // маршрут без бизнес-центра: улица ведёт прямо к офису (узла «БЦ» нет)
  if(!R.segs.includes('bc')){ const bi=N.findIndex(n=>n.t==='bc'); if(bi>0){ const gi=G.findIndex(g=>g.a===bi&&g.t==='in'); if(gi>=0){ G.splice(gi,1); N.splice(bi,1); G.forEach(g=>{ if(g.a>bi) g.a--; if(g.b>bi) g.b--; }); } } }
  // МЦД до метро (из области): дом → МЦД (низ) → пересадка вверх → метро → улица
  if(RT.x&&R.segs.indexOf(RT.x.id)>=0&&R.segs.indexOf(RT.x.id)<R.segs.indexOf('metro')){ const xs=N.map((n,i)=>n.t==='x'?i:-1).filter(i=>i>=0), sts=N.map((n,i)=>n.t==='st'?i:-1).filter(i=>i>=0); if(xs.length===2&&sts.length){
      const gF=G.find(g=>g.t==='fork'), gX=G.find(g=>g.t==='xm'), gU=G.find(g=>g.t==='forkup'), mg=G.filter(g=>g.t==='metro'||g.t==='metro2'), metroSeg=(mg[0]&&mg[0].seg)||(plan.segs||[]).find(s=>s.id==='metro'), s2seg=gU.seg, tail=N.slice(xs[1]+1);
      const N2=[N[0],N[xs[0]],N[xs[1]],...sts.map(i=>N[i]),...tail], G2=[]; let i=0; const add=(t,w,seg,ex)=>{ G2.push(Object.assign({t,w,seg,a:i,b:i+1},ex||{})); i++; };
      add('fork',gF.w,gF.seg); add('xm',gX.w,gX.seg); add('forkup',1.1,metroSeg,{walk:1}); mg.forEach(g=>add(g.t,g.w,g.seg)); const st2=sts.length; void st2;
      add('walk',1.3,s2seg); for(const g of G.filter(g=>g.a>xs[1]&&g.t!=='forkup')) add(g.t,g.w,g.seg); N=N2; G=G2; RT.xFirst=true; } }
  RT.N=N; RT.G=G; return RT; }
// ← r41.js:162
HOOK.wrap('m5Route','ui.r41_162',function(_mr,idx,day,plan){ const RT=_mr(idx,day,plan); RT.plan=plan; if(plan&&plan.route&&!plan.wk) rt41Reorder(RT,plan); R41.layEx=(plan&&plan.route&&!plan.wk)?(RT.x?17:13):0; return RT; });
// ← r41.js:164
// выбор маршрута: 4×2 карточки; закрытые — серые с замком, «ещё N очк. · или M дней» и полоса к открытию (что ближе)
function rt41Ico(kind,x,y,k){ if(kind==='walk') m5Steps(x,y,k,'#3a3442'); else if(kind==='bus') m5MiniIco('bus',x,y,k); else if(kind==='metro') m5MSign(x,y,k); else if(kind==='mck') m5Lamp(x,y,k,'sq','next',true,4*k); else if(kind==='mcd') m5Lamp(x,y,k,'tri','next',true,4*k); else if(kind==='bc') m5Bc(x,y+6*k,k); else if(kind==='x'){ ctx.fillStyle=P.ink; ctx.fillRect(x-4*k,y-k,8*k,2*k); ctx.fillRect(x+2*k,y-3*k,2*k,6*k); } }
// ← r41.js:165
function rt41Legs(R){ const o=[R.bus?'bus':'walk']; for(const s of R.segs){ if(s==='metro'){ o.push('metro'); if(R.transfer) o.push('x'); } else if(s==='mck'||s==='mcd') o.push(s); else if(s==='bc') o.push('bc'); } if(!R.segs.includes('bc')) o.push('walk'); return o; }
// ← r41.js:166
function m5Picker(Y,pl,plan){ rt41Init(); const k=Y.k, pad=m5Pad(k), hs=Y.hs, hy=pl.iy+Math.round((hs-3*k)/2), r=save.routes, fsH=m5fs(12,k), fsS=m5fs(10,k);
  const nOpen=r.open.length; m5Lab('ВЫБЕРИ МАРШРУТ',pl.ix+pad,hy+.5,fsH,'#3a2a48','left','hdr');
  // закрыть
  const cs=Math.round(Math.max(10*k,Math.min(14*k,hs))), cxx=pl.ix+pl.iw-pad-cs; m5Box(cxx,hy-cs/2,cs,cs,'#e8dcc4',k); m5Lab('✕',cxx+cs/2-txtW('✕',fsS)/2,hy+.5,fsS,'#4a3a5a','left','chip'); const hb=Math.max(28*DPR/SC,cs); buttons.push({x:Math.min(cxx-2*k,cxx+cs+2*k-Math.max(cs+4*k,hb)),y:hy-hb/2,w:Math.max(cs+4*k,hb),h:hb,id:'pclose',cb:()=>{ m5Sheet(false); SFX.ui(); }});
  { const x0=pl.ix+pad+txtW('ВЫБЕРИ МАРШРУТ',fsH)+8*k, x1=cxx-6*k, s=[`открыто ${nOpen} из 8 · новый маршрут — за очки ИЛИ за дни, что раньше`,`открыто ${nOpen} из 8 · очки или дни`,`${nOpen} из 8`].find(s=>txtW(s,fsS)*1.08+4*k<=x1-x0); if(s) m5Lab(s,Math.round(x1-txtW(s,fsS)*1.08),hy+.5,fsS,'#6a6478','left','legend'); }
  const gap=Math.max(3*k,4), cols=4, top=pl.iy+hs+gap, cw=Math.floor((pl.iw-2*pad-(cols-1)*gap)/cols), chh=Math.floor((pl.iy+pl.ih-top-gap-gap)/2); R41.cards=[];
  for(const R of ROUTES41){ const i=R.id-1, cx=pl.ix+pad+(i%cols)*(cw+gap), cy=top+Math.floor(i/cols)*(chh+gap), open=r.open.includes(R.id), cur=r.cur===R.id, fresh=open&&!r.seen.includes(R.id);
    if(cur){ ctx.fillStyle='#5ad888'; ctx.fillRect(cx-2*k,cy-2*k,cw+4*k,chh+4*k); } m5Box(cx,cy,cw,chh,open?'#fffaf0':'#e4e0e8',k); const th=Math.round(Math.max(9*k,Math.min(12*k,fsS*1.7))); ctx.fillStyle=open?(cur?'#2aa860':'#3a6ad8'):'#a8a4b4'; ctx.fillRect(cx,cy,cw,th);
    const tag=cur?'СЕГОДНЯ':fresh?'НОВЫЙ!':''; const tfs=m5fs(9,k), tagW=tag?txtW(tag,tfs)+4*k:0; let hdrTxt=[R.id+' · '+R.n,R.id+' '+R.n].find(q=>txtW(q,fsS)<=cw-6*k-tagW), tagIn=!!hdrTxt; if(!hdrTxt){ hdrTxt=[R.id+' · '+R.n,R.id+' '+R.n,R.n].find(q=>txtW(q,fsS)<=cw-6*k)||R.n; } let hf=fsS; while(txtW(hdrTxt,hf)>cw-6*k&&hf>m5fs(8,k)) hf-=.5; m5Lab(hdrTxt,cx+3*k,cy+th/2+.5,hf,'#fff','left','pcard'); if(tag&&tagIn) m5Lab(tag,cx+cw-3*k-txtW(tag,tfs),cy+th/2+.5,tfs,cur?'#d8ffe0':'#ffe680','left','pcard'); R41.tagBadge=tag&&!tagIn?tag:'';
    const legs=rt41Legs(R), body=chh-th, iy=Math.round(cy+th+Math.min(body*.36,13*k)), n=legs.length, x0=cx+8*k, x1=cx+cw-8*k; ctx.globalAlpha=open?1:.4; ctx.fillStyle='#8a8898'; ctx.fillRect(x0,iy-k,x1-x0,2*k);
    const ik=(x1-x0)/n>=13*k?k:Math.max(1,k-1); legs.forEach((lg,j)=>{ const x=Math.round(x0+(x1-x0)*(j+.5)/n); ctx.fillStyle=open?'#fffaf0':'#e4e0e8'; ctx.fillRect(x-6*ik,iy-6*ik,12*ik,12*ik); rt41Ico(lg,x,iy,ik); }); ctx.globalAlpha=1;
    const by=cy+chh-Math.round(Math.max(6*k,fsS*.9)); { const ny=Math.round(iy+8*k+fsS*.8), LH=Math.ceil(Math.max(fsS,MINPX())*1.15)+1, lim=by-(open?LH:2*LH); if(ny<lim){ const rec=open&&(r.best[R.id]|0)?'рекорд '+fmtN41(r.best[R.id]):'', nl=Math.max(1,Math.floor((lim-ny)/LH)+1), ww=cw-6*k; let lines=null; for(const src of ['новое: '+R.neu,R.neu,R.neuS||R.neu]){ for(let f=fsS;f>=m5fs(8,k)-.01&&!lines;f-=.5){ const L=wrap41(src,ww,f); if(L&&L.length<=Math.min(nl,2)) lines={L,f}; } if(lines) break; } if(!lines) lines={L:wrap41(R.neuS||R.neu,ww,m5fs(8,k))||[R.neuS||R.neu],f:m5fs(8,k)}; lines.L.forEach((q,j)=>m5Lab(q,cx+3*k,ny+j*LH,lines.f,open?'#8a6a2a':'#8a8498','left','pcard')); if(rec&&ny+lines.L.length*LH<lim) m5Lab(rec,cx+3*k,ny+lines.L.length*LH,fsS,'#5a4a6a','left','pcard'); } }
    if(open){ m5Lab('≈'+R.len.split('–')[0],cx+3*k,by,fsS,'#5a4a6a','left','pcard'); const st=r.stars[R.id]|0; for(let q=0;q<3;q++) starPx(cx+cw-3*k-36+6+q*12,by,q<st); if(R41.tagBadge){ const tb=R41.tagBadge, tfs2=m5fs(9,k), bw2=txtW(tb,tfs2)+6*k, bh2=Math.max(tfs2,MINPX())+3*k, l0=cx+3*k+txtW('≈'+R.len.split('–')[0],fsS)+3*k, r0=cx+cw-3*k-36-3*k, bx2=Math.round(Math.max(l0,(l0+r0)/2-bw2/2)); ctx.fillStyle=cur?'#2aa860':'#e0a020'; ctx.fillRect(bx2,Math.round(by-bh2/2),Math.round(bw2),Math.round(bh2)); m5Lab(tb,bx2+3*k,by+.5,tfs2,'#fff','left','pcard'); R41.tagBadge=''; } }
    else { const pl2=Math.max(0,R.pts-save.career), dl=Math.max(0,R.days-r.days), f=Math.max(save.career/Math.max(1,R.pts),r.days/Math.max(1,R.days)); m5LockIco(cx+6*k,by-1*k,k,'#6a6478');
      const l1=m5Fit('ещё '+fmtN41(pl2)+' очк.',cw-16*k,fsS), l2='или '+dl+' '+dn41(dl); const LH2=Math.ceil(Math.max(fsS,MINPX())*1.15)+1, two=by-LH2-Math.max(fsS,MINPX())*.6>=cy+th+2*k; if(two){ m5Lab(l1,cx+12*k,by-LH2,fsS,'#4a3a5a','left','pcard'); m5Lab(m5Fit(l2,cw-16*k,fsS),cx+12*k,by,fsS,'#6a5a7a','left','pcard'); } else m5Lab(m5Fit(l1+' · '+l2,cw-16*k,fsS),cx+12*k,by,fsS,'#4a3a5a','left','pcard');
      ctx.fillStyle='#c8c4d0'; ctx.fillRect(cx+3*k,cy+chh-3*k,cw-6*k,2*k); ctx.fillStyle='#ffc04a'; ctx.fillRect(cx+3*k,cy+chh-3*k,Math.round((cw-6*k)*Math.min(1,f)),2*k); }
    R41.cards.push({id:R.id,x:cx,y:cy,w:cw,h:chh,open});
    buttons.push({x:cx,y:cy,w:cw,h:chh,id:'route'+R.id,cb:()=>{ SFX.ui(); if(open){ if(r.cur!==R.id){ if(save.segSave&&save.segSave.route&&save.segSave.route!==R.id){ const now=performance.now(); if(!(R41.swc&&R41.swc.id===R.id&&now-R41.swc.t<3500)){ R41.swc={id:R.id,t:now}; say('Начатый день пропадёт. Тапни ещё раз, чтобы сменить',2.6,'#ffd23f'); MAP5.msg={s:'ТАПНИ ЕЩЁ РАЗ: ПРОГРЕСС ДНЯ ПРОПАДЁТ',t:3}; return; } R41.swc=null; save.segSave=null; } r.cur=R.id; } if(!r.seen.includes(R.id)) r.seen.push(R.id); store(); m5Sheet(false); MAP5.msg={s:'МАРШРУТ '+R.id+': '+R.n,t:3}; }
      else { const pl3=Math.max(0,R.pts-save.career), dl3=Math.max(0,R.days-r.days); say('Откроется через '+fmtN41(pl3)+' очк. или '+dl3+' '+dn41(dl3),2.2,'#ffd23f'); MAP5.msg={s:'ЗАКРЫТ: ЕЩЁ '+fmtN41(pl3)+' ОЧК. ИЛИ '+dl3+' '+dn41(dl3).toUpperCase(),t:3}; } }}); } }
// ← r41.js:190
HOOK.wrap('tripHUD','ui.r41_190',function(_h,...__a){ _h.apply(this,__a); if(G.scene!=='trip'||TR.mode!=='trip'||!TR.route||!TR.z||paused) { R41.chips=null; TR.hudScr=null; return; }
  const L=SA.l+4, T=SA.t+3, cur=rt41ScrOf(TR.z); if(!cur) return; const names=['ДОМ','МЕТРО','ОФИС'], cw=Math.max(30,Math.ceil(Math.max(...names.map(n=>txtW('✓ '+n,6))))+6), ch=Math.max(11,Math.ceil(MINPX()*1.3)), y=T+33; R41.chips=[];
  ctx.fillStyle='#120c18ee'; ctx.fillRect(L,y,cw*3+4,ch+2);
  for(let i=1;i<=3;i++){ const x=L+1+(i-1)*(cw+1), on=i===cur, done=i<cur; ctx.fillStyle=on?'#2aa860':done?'#1f5a3a':'#3a3050'; ctx.fillRect(x,y+1,cw,ch);
    if(on){ ctx.fillStyle='#5ad888'; ctx.fillRect(x,y+1,Math.round(cw*rt41ScrProg()),2); }
    G.labels.push([(done?'✓':String(i))+' '+names[i-1],x+cw/2,y+1+ch/2,6,on?'#fff':done?'#bfe6b0':'#9a8ab8']); R41.chips.push({i,x,y:y+1,w:cw,h:ch}); }
  if(typeof ux5Reg==='function') ux5Reg('hud',L,y,cw*3+4,ch+2); TR.hudScr={x:L,y,w:cw*3+4,h:ch+2};
  if(TR.legCard) rt41DrawCard(TR.legCard); });
// ← r41.js:198
function rt41Next3(R,to){ const zs=TR.zones||[]; if(to===2){ const st=LEVELS[R.idx]; const car=zs.find(q=>q.k==='car'); return 'дальше: метро'+(st&&st.name?' «'+st.name+'»':'')+(car?' → '+car.stops+' '+(car.stops===1?'остановка':car.stops<5?'остановки':'остановок'):'')+(R.transfer?' и пересадка':''); }
  if(to===3) return R.segs.includes('bc')?'дальше: улица → бизнес-центр → офис':'дальше: улица → офис'; return ''; }
// ← r41.js:200
function rt41DrawCard(c){ const R=rt41(TR.route), a=Math.min(1,c.t/.15); ctx.fillStyle='rgba(18,12,24,'+(.55*a).toFixed(3)+')'; ctx.fillRect(0,0,W,H);
  const w=Math.min(380,W-SA.l-SA.r-24), h=98, cx=Math.round(W/2-w/2), cy=Math.round(H/2-h/2-4); G.labels=G.labels.filter(l=>!(l[1]>cx-80&&l[1]<cx+w+80&&l[2]>cy-8&&l[2]<cy+h+8));
  ctx.fillStyle=P.ink; ctx.fillRect(cx-2,cy-2,w+4,h+4); ctx.fillStyle='#fffaf0'; ctx.fillRect(cx,cy,w,h); ctx.fillStyle='#2aa860'; ctx.fillRect(cx,cy,w,18);
  const k=Math.max(0,TR.tLeft/TR.tTotal), mm=Math.min(19,Math.floor(20*(1-k))); G.labels.push(['ЭКРАН '+c.from+' ИЗ 3 ПРОЙДЕН ✓  ·  на часах 08:'+String(40+mm).padStart(2,'0'),W/2,cy+9,8,'#fff']);
  const tw=(w-40)/3; for(let i=1;i<=3;i++){ const x0=cx+10+(i-1)*(tw+10), on=i===c.to, done=i<c.to; ctx.fillStyle=P.ink; ctx.fillRect(Math.round(x0-1),cy+27,Math.round(tw+2),24); ctx.fillStyle=done?'#bfe6b0':on?'#ffd23f':'#efe6d2'; ctx.fillRect(Math.round(x0),cy+28,Math.round(tw),22);
    const pre=(done?'✓ ':on?'▶ ':'')+i, s=[pre+' · '+RT41_SN[i-1],pre+' '+RT41_SN[i-1],pre+' '+['ДОМ→МЕТРО','МЕТРО','МЕТРО→ОФИС'][i-1],pre+' '+['ДОМ→М','МЕТРО','→ОФИС'][i-1],pre].find(q=>txtW(q,6)<=tw-4)||pre; let f=7; while(f>6&&txtW(s,f)>tw-4) f-=.5; G.labels.push([s,x0+tw/2,cy+39,f,'#2a1d33','center',null]); }
  let nx=rt41Next3(R,c.to), f2=8; while(f2>6&&txtW(nx,f2)>w-16) f2-=.5; G.labels.push([nx,W/2,cy+64,f2,'#3a2a48','center',null]); G.labels.push(['тапни, чтобы ехать',W/2,cy+82,7,'#7a6a9a','center',null]); R41.cardRect={x:cx,y:cy,w,h}; }
// ← r41.js:211
// ---------- ролик-объяснение, сцена 4: «новые маршруты открываются» (карточки маршрутов, без замков на участках) ----------
function fb6Routes(cx,cy,pw,ph,k,lt){ const ids=[1,2,4,7], n=ids.length, gap=Math.round(8*k), cw=Math.min(Math.round((pw-40-gap*(n-1))/n),Math.round(120*k)), chh=Math.round(ph*.5), x0=Math.round(cx-(cw*n+gap*(n-1))/2), y0=Math.round(cy-chh/2+2*k);
  G.labels.push(['ОЧКИ ИЛИ ДНИ → НОВЫЕ МАРШРУТЫ',cx,cy-ph/2+14,10,'#3a2a48','center',null]); const R=(a,b,c,d,col)=>{ ctx.fillStyle=col; ctx.fillRect(Math.round(a),Math.round(b),Math.round(c),Math.round(d)); };
  const last=rt41(ids[n-1]), cnt=l=>{ const pk=Math.max(0,Math.min(1,l/(n*.9))); return {pts:Math.round(last.pts*pk),dd:1+Math.round((last.days-1)*pk)}; }, isOp=(Rt,c)=>c.pts>=Rt.pts||c.dd>=Rt.days, C=cnt(lt), C0=cnt(lt-.7);
  ids.forEach((id,j)=>{ const Rt=rt41(id), x=x0+j*(cw+gap), op=isOp(Rt,C), fresh=op&&j>0&&!isOp(Rt,C0); R(x-2,y0-2,cw+4,chh+4,P.ink); R(x,y0,cw,chh,op?(fresh?'#fff2b0':'#e9f6e2'):'#ece6f2'); R(x,y0,cw,Math.round(chh*.22),op?'#2aa860':'#8a8898');
    G.labels.push(['МАРШРУТ '+id,x+cw/2,y0+chh*.11,7,'#fff','center',null]); { const col=op?'#2a1d33':'#7a6a8a'; let f=7; while(f>6&&txtW(Rt.n,f)>cw-6) f-=.5; if(txtW(Rt.n,f)<=cw-6) G.labels.push([Rt.n,x+cw/2,y0+chh*.36,f,col,'center',null]); else { const L=wrap41(Rt.n,cw-6,6)||[Rt.n]; L.slice(0,2).forEach((q,j)=>G.labels.push([q,x+cw/2,y0+chh*(L.length>1?.31+j*.11:.36),6,col,'center',null])); } }
    const ik=Math.min(k*.8,chh*.2/12), legs=rt41Legs(Rt), st=Math.min(16*ik,(cw-10)/legs.length), lx=x+cw/2-(legs.length-1)*st/2; if(op) legs.forEach((g,q)=>rt41Ico(g,Math.round(lx+q*st),Math.round(y0+chh*.6),ik));
    else { m5LockIco(x+cw/2,Math.round(y0+chh*.6),ik,'#8a8898'); }
    G.labels.push([op?(fresh?'НОВЫЙ!':'открыт'):('ещё '+fmtN41(Rt.pts)+' очк.'),x+cw/2,y0+chh*.85,7,op?(fresh?'#c8581a':'#1f8a4a'):'#5a4a6a','center',null]); });
  const pts=C.pts, dd=C.dd;
  G.labels.push(['очки: '+fmtN41(pts)+'   ·   день '+dd+'   — что раньше, то и открывает',cx,Math.round((y0+chh+cy+ph/2)/2),8,'#3a2a48','center',null]); }
// ← r41.js:233
// автобус: пока герой едет внутри, подсказки событий улицы не показываем (они про пешехода)
HOOK.wrap('say','ui.r41_233',function(_say,...__a){ try{ const z=TR&&TR.z, h=G.hero; if(G.scene==='trip'&&h&&h.hide&&z&&z.k==='street'&&z.bus&&z.bus.st==='ride') return; }catch(e){} return _say.apply(this,__a); },{replace:true,why:'A-14: ранний выход без оригинала, как в r41.js:233'});
// ← r41.js:234
HOOK.wrap('goalText','ui.r41_234',function(_gt,...__a){ let [z]=__a; try{ const h=G.hero; if(z&&z.k==='street'&&h&&h.hide&&z.bus&&z.bus.st==='ride') return 'Едем на автобусе до метро'; }catch(e){} return _gt.apply(this,__a); },{replace:true,why:'A-14: ранний выход без оригинала, как в r41.js:234'});
// ← r411.js:12
// ---------- 5) карточки «НОВОЕ · …» и объяснения: без таймера и без значка часов — ждут кнопку; игра и таймер поездки стоят (TR.smod) ----------
const NOAUTO411=new Set(['tut','btut','m3caught']);
// ← r411.js:13
HOOK.wrap('st4Modal','ui.r411_13',function(_m,m){ if(m&&(NOAUTO411.has(m.id)||/^НОВОЕ/.test(m.title||''))&&m.opts){ m=Object.assign({},m); delete m.auto; delete m.onAuto; m.clock=0; m.noAuto411=1; } return _m(m); });
// ← r412.js:202

// ---------- 7) подсказки мира (МЕСТО и т.п.) не наезжают на подпись джойстика «ДВИГАЙ» (первые 6 с) ----------
HOOK.wrap('drawTrip','ui.r412_202',function(_d,...__a){ const r=_d.apply(this,__a); try{ const L=G.labels, k=L&&L.find(l=>l[0]==='ДВИГАЙ'); if(k){ const bx=(l)=>{ const hw=txtW(l[0],l[3])/2+2, hh=l[3]/2+2, cx=l[5]==='left'?l[1]+hw:l[5]==='right'?l[1]-hw:l[1]; return [cx-hw,l[2]-hh,cx+hw,l[2]+hh]; }, K=bx(k);
      G.labels=L.filter(l=>{ if(l===k||typeof l[0]!=='string') return true; const B=bx(l); return !(B[2]>K[0]&&B[0]<K[2]&&B[3]>K[1]&&B[1]<K[3]); }); } }catch(e){ if(!R412.err) R412.err=String(e); } return r; });
// ← r412.js:206

// ---------- 8) вагоны (метро/МЦК/МЦД): подсказки МЕСТО/ПОРУЧЕНЬ/СКОРО/ТАМБУР не налезают друг на друга, на рекламу и на ДВИГАЙ ----------
function r412LabBox(l){ const s=Math.max(l[3],typeof MINPX==='function'?MINPX():0), hw=txtW(l[0],s)/2+2, hh=s*.62+1, al=l[5]||'center', cx=al==='left'?l[1]+hw-2:al==='right'?l[1]-hw+2:l[1]; return [cx-hw,l[2]-hh,cx+hw,l[2]+hh]; }
// ← r412.js:207
function r412AdRects(z){ const R=[]; if(z.k==='car'){ const MT=car4MT(); R.push([-10,MT+5,W+10,MT+19]); }
  else if(z.k==='mtrain'){ const MT=FY0-66, ay=Math.round(MT*.7)+1, ah=Math.max(12,Math.round(MT*.16)), c=G.cam, lx=z.layX||0;
    for(const car of z.cars||[]) (car.mods||[]).forEach((m,mi)=>{ if(m.part!=='seat'||(mi+car.i)%2) return; const ax=Math.round(m.x-c)+12+lx; if(ax>W+4||ax<-48) return; R.push([ax-2,ay-2,ax+42,ay+ah+2]); }); }
  return R; }
// ← r412.js:211
const R412HINT=/^(⚡?МЕСТО|ПОРУЧЕНЬ|СКОРО|ТАМБУР)$/;
// ← r412.js:212
function r412HintLayout(){ const z=TR.z; R412.hl=null; if(G.scene!=='trip'||!z||(z.k!=='car'&&z.k!=='mtrain')) return;
  const L=G.labels, hit=(A,B)=>A[2]>B[0]&&A[0]<B[2]&&A[3]>B[1]&&A[1]<B[3], ads=r412AdRects(z);
  const fixed=L.filter(l=>typeof l[0]==='string'&&!R412HINT.test(l[0])).map(r412LabBox), hx=G.hero.x-G.cam;
  const hints=L.filter(l=>typeof l[0]==='string'&&R412HINT.test(l[0])), pri=l=>/МЕСТО/.test(l[0])?0:l[0]==='ПОРУЧЕНЬ'?1:2;
  hints.sort((a,b)=>pri(a)-pri(b)||Math.abs(a[1]-hx)-Math.abs(b[1]-hx));
  const placed=[], drop=new Set(), top=(SA.t||0)+56; let moved=0;
  for(const l of hints){ const y0=l[2]; let ok=false;
    for(const dy of [0,-3,3,-6,6,-9,9,-12,-15,-18,-21,-24,-27,-30,-34,-38,-42,-46,-50]){ l[2]=y0+dy; const B=r412LabBox(l); if(B[1]<top||B[3]>H-2) continue;
      if(ads.some(a=>hit(B,a))||fixed.some(a=>hit(B,a))||placed.some(a=>hit(B,a))) continue; ok=true; if(dy) moved++; placed.push(B); break; }
    if(!ok){ l[2]=y0; drop.add(l); } }
  if(drop.size) G.labels=L.filter(l=>!drop.has(l)); R412.hl={n:hints.length,moved,drop:drop.size,ads:ads.length}; }
// ← r412.js:223
HOOK.wrap('drawTrip','ui.r412_223',function(_d,...__a){ const r=_d.apply(this,__a); try{ r412HintLayout(); }catch(e){ if(!R412.err) R412.err=String(e); } return r; });
// ← r413.js:12

// ---------- конфиги глав (те же объекты, что startLearn*) ----------
function r413Zones(){
  const metro=LEARN_ZONES().map((z,i)=>({id:['metro.gate','metro.esc','metro.plat','metro.car','metro.exitz'][i],label:['ТУРНИКЕТЫ','ЭСКАЛАТОР','ПЛАТФОРМА','ВАГОН','ВЫХОД'][i],short:null,z}));
  metro.push({id:'metro.passage',label:'ПЕРЕХОД',short:null,z:{k:'passage',title:'ОБУЧЕНИЕ: ПЕРЕХОД',feat:[],flow:'two',d:0}});
  const streetCfg=[
    {id:'street.light',label:'СВЕТОФОР И ПЕРЕУЛОК',short:'СВЕТОФОР',ev:'light',weather:'clear',seed:11},
    {id:'street.works',label:'РЕМОНТ (ДОСКА)',short:'РЕМОНТ',ev:'works',weather:'clear',seed:12},
    {id:'street.puddle',label:'ЛУЖИ',short:null,ev:'puddle',weather:'rain',seed:13},
    {id:'street.ice',label:'ГОЛОЛЁД',short:null,ev:'ice',weather:'snow',seed:14},
    {id:'street.promo',label:'ПРОМОУТЕР',short:null,ev:'promo',weather:'clear',seed:15}];
  const street=streetCfg.map(c=>({id:c.id,label:c.label,short:c.short,z:{k:'street',seg:'street1',ev:c.ev,v:0,weather:c.weather,d:0,seed:c.seed}}));
  const mcdZ=[
    {id:'mcd.mgate',label:'ВАЛИДАТОР',short:null,z:{k:'mgate',kind:'mcd',seg:'mcd',d:0,seed:21}},
    {id:'mcd.mplat',label:'ПЛАТФОРМА И ТАБЛО',short:'ПЛАТФОРМА',z:{k:'mplat',kind:'mcd',seg:'mcd',d:0,seed:21,board:3,shift:1}},
    {id:'mcd.mtrain',label:'ЭЛЕКТРИЧКА И КОНТРОЛЁРЫ',short:'ЭЛЕКТРИЧКА',z:{k:'mtrain',kind:'mcd',seg:'mcd',d:0,seed:22,ride:44,stops:1,crowd:10,ctl:{both:true,at:9},smoker:true,wcEnd:9,news:true,fat:2}},
    {id:'mcd.mexit',label:'ВЫХОД',short:null,z:{k:'mexit',kind:'mcd',seg:'mcd',d:0,seed:23,exit:1}}];
  const bcZ=[
    {id:'bc.bcgate',label:'ТУРНИКЕТ И ОХРАННИК',short:'ТУРНИКЕТ',z:{k:'bcgate',seg:'bc',d:0,seed:41,fails:1,guard:true,qa:0,flip:false}},
    {id:'bc.bclift',label:'ЛИФТ',short:null,z:{k:'bclift',seg:'bc',d:0,seed:42,v:0}},
    {id:'bc.bcstairs',label:'ЛЕСТНИЦА',short:null,z:{k:'bcstairs',seg:'bc',d:0,seed:43,floors:5}}];
  return {
    metro:{n:'МЕТРО',col:'#3d5ab0',mode:'learn',start:()=>startLearn(), done:()=>!!save.learned, items:metro},
    street:{n:'УЛИЦА',col:'#2aa860',mode:'learn2',start:()=>startLearnStreet(), done:()=>!!save.learned2, items:street},
    mcd:{n:'МЦД',col:'#d8501f',mode:'learn3',start:()=>startLearnMcd(), done:()=>!!save.learned3, items:mcdZ},
    bc:{n:'БЦ',col:'#8a5a3a',mode:'learn4',start:()=>startLearnBc(), done:()=>!!save.learned4, items:bcZ}
  };
}
// ← r413.js:38
const R413_ORDER=['metro','street','mcd','bc'];
// ← r413.js:41

// миграция сейва подлокаций
function r413MigLearnOne(){
  if(!save.learnOne||typeof save.learnOne!=='object'||Array.isArray(save.learnOne)) save.learnOne={};
}
// ← r413.js:44
r413MigLearnOne();
// ← r413.js:45
HOOK.wrap('store','ui.r413_45',function(_st,...__a){ r413MigLearnOne(); return _st.apply(this,__a); });
// ← r413.js:48

// ---------- запуск одной подлокации ----------
function r413LearnOne(ch,i){
  const C=r413Zones()[ch]; if(!C||!C.items[i]) return;
  const it=C.items[i], z=Object.assign({},it.z,{last:true,d:it.z.d|0});
  G.lpick=0; TR._r413one={ch,key:it.id,i};
  startTrip(0,{mode:C.mode,budget:999,zones:[z]});
  if(C.mode==='learn'){ TR.name='Учебная · '+it.label; TR.lw={coins:20,tokens:0,rides:0,unlim:'',debt:0}; TR.ls=0; TR.lA=0; TR.lsw=0; TR.lcard=null; TR.lshown=0; TR.lstart=null;
    // для одиночной зоны промотаем шаги до своей (learn.js while тоже сделает, но сразу ставим на первый шаг зоны)
    while(TR.ls<LSTEPS.length&&LSTEPS[TR.ls][0]!==z.k) TR.ls++;
  }
  else if(C.mode==='learn2'){ TR.name='Учебная улица · '+it.label; }
  else if(C.mode==='learn3'){ TR.name='Учебная электричка · '+it.label; TR.lw3={coins:99,tokens:9,rides:0,unlim:false}; TR.hare=1; TR.hareSeg='mcd'; }
  else if(C.mode==='learn4'){ TR.name='Учебный БЦ · '+it.label; }
  tev('learn_one_'+it.id);
  // карточка «НОВОЕ · ПЕРЕХОД» один раз (без таймера)
  if(it.id==='metro.passage'){ save.tut=save.tut||{}; if(!save.tut.st_passage){ save.tut.st_passage=1; try{ store(); }catch(e){}
    // покажем после старта зоны через небольшой хук
    TR._r413passCard=1; } }
}
// ← r413.js:66
function r413StartAll(ch){ const C=r413Zones()[ch]; if(!C) return; G.lpick=0; TR._r413one=null; C.start(); }
// ← r413.js:86

// ---------- UI: меню глав + подменю ----------
function r413LabFit(label,short,maxW,fs){ if(txtW(label,fs)<=maxW) return label; if(short&&txtW(short,fs)<=maxW) return short; return short||label; }
// ← r413.js:87
function r413DrawChapters(){
  buttons.length=0; G.labels.length=0;
  ctx.fillStyle='rgba(10,6,20,.6)'; ctx.fillRect(0,0,W,H);
  const w=Math.min(W-60,300), hh=112, x=Math.round(W/2-w/2), y=Math.round(Math.max(SA.t+8,H/2-hh/2));
  ctx.fillStyle=P.ink; ctx.fillRect(x-2,y-2,w+4,hh+4); ctx.fillStyle='#fff8e8'; ctx.fillRect(x,y,w,hh);
  G.labels.push(['ОБУЧЕНИЕ · ГЛАВА',W/2,y+14,11,'#d8265e','center',null]);
  const Z=r413Zones(), bw=Math.round((w-30)/2), bh=28, gap=10, y0=y+28;
  R413_ORDER.forEach((ch,i)=>{
    const C=Z[ch], col=i%2, row=Math.floor(i/2), bx=x+10+col*(bw+10), by=y0+row*(bh+gap);
    const mark=C.done()?' ✓':'';
    bigBtn(C.n+mark,bx,by,bw,bh,C.col,()=>{ G.lpick={ch}; SFX.ui&&SFX.ui(); },'lp'+i,9);
  });
  buttons.unshift({x:0,y:0,w:W,h:H,id:'lpx',cb:()=>{ G.lpick=0; }});
}
// ← r413.js:101
function r413DrawSub(ch){
  const Z=r413Zones(), C=Z[ch]; if(!C){ G.lpick=1; return r413DrawChapters(); }
  buttons.length=0; G.labels.length=0;
  ctx.fillStyle='rgba(10,6,20,.6)'; ctx.fillRect(0,0,W,H);
  const n=C.items.length, cols=n>=5?3:2;
  const bw0=cols===3?108:130;
  const pw=Math.min(W-40, cols===3?360:300);
  const bh=Math.max(26, Math.round(44*DPR/SC));
  const gap=6, rows=Math.ceil(n/cols);
  const titleH=24, botH=bh+8, gridH=rows*bh+(rows-1)*gap;
  const hh=titleH+8+gridH+botH+10;
  const x=Math.round(W/2-pw/2), y=Math.round(Math.max(SA.t+6, Math.min(H-SA.b-hh-6, H/2-hh/2)));
  ctx.fillStyle=P.ink; ctx.fillRect(x-2,y-2,pw+4,hh+4); ctx.fillStyle='#fff8e8'; ctx.fillRect(x,y,pw,hh);
  G.labels.push(['ОБУЧЕНИЕ · '+C.n,W/2,y+14,11,C.col,'center',null]);
  const bw=Math.floor((pw-20-(cols-1)*gap)/cols);
  const fs=9;
  r413MigLearnOne();
  C.items.forEach((it,i)=>{
    const col=i%cols, row=Math.floor(i/cols);
    const bx=x+10+col*(bw+gap), by=y+titleH+8+row*(bh+gap);
    const mark=save.learnOne[it.id]?' ✓':'';
    const lab=r413LabFit(it.label,it.short,bw-10,fs)+mark;
    bigBtn(lab,bx,by,bw,bh,C.col,()=>{ r413LearnOne(ch,i); },'ls'+i,fs);
  });
  const by=y+titleH+8+rows*(bh+gap)+4;
  const half=Math.floor((pw-20-gap)/2);
  bigBtn('← НАЗАД',x+10,by,half,bh,'#5a4a7a',()=>{ G.lpick=1; SFX.ui&&SFX.ui(); },'lsback',9);
  bigBtn('ВСЯ ГЛАВА ▶',x+10+half+gap,by,half,bh,C.col,()=>{ r413StartAll(ch); },'lsall',9);
  // тап мимо панели = назад в меню глав (не закрывать совсем — удобнее)
  buttons.unshift({x:0,y:0,w:W,h:H,id:'lpx',cb:()=>{ G.lpick=1; }});
}
// ← r413.js:132
HOOK.wrap('drawTitle','ui.r413_132',function(_dt,...__a){
    _dt.apply(this,__a);
    if(!G.lpick) return;
    // перекрываем то, что нарисовали street4ev/office4
    if(G.lpick===1||G.lpick===true) return r413DrawChapters();
    if(G.lpick&&typeof G.lpick==='object'&&G.lpick.ch) return r413DrawSub(G.lpick.ch);
  });
// ← r413.js:140
window.__r413={ver:R413.ver,zones:r413Zones,learnOne:r413LearnOne,startAll:r413StartAll,order:R413_ORDER};
// ← r414.js:225
// обучение / UI-тексты про «встань у двери»
{ const _lp=typeof LEARN_PROG!=='undefined'?LEARN_PROG:null;
  if(Array.isArray(window.LEARN_STEPS)){ /* noop */ }
}
// ← r414.js:228
try{
  if(typeof ui31Tips==='object'){ /* older */ }
}catch(e){}
// ← r414.js:232
// ui31 goalText для plat/mplat/xfer
if(typeof goalText==='function') HOOK.wrap('goalText','ui.r414_233',function(_gt,...__a){ let [z]=__a; try{
      if(z&&(z.k==='plat'||z.k==='mplat')){
        if(z.boarded) return 'Ты внутри!';
        if(z.ph==='open'||z.ph==='closing') return z.atDoor?'Жми ВОЙТИ!':'Подойди к открытой двери';
        return 'Поезд подходит — жди у вагона';
      }
      if(z&&z.k==='xfer'){ if(z.boarded) return 'Обратно, одну остановку…'; return z.atDoor?'Жми ВОЙТИ!':'Подойди к двери обратного поезда'; }
    }catch(e){} return _gt.apply(this,__a); },{replace:true,why:'A-14: ранний выход без оригинала, как в r414.js:233'});
// ← r414.js:243
// карточки обучения plat
try{
  if(typeof TUT!=='undefined'&&TUT&&TUT.plat){ TUT.plat[1]='Подойди к открытой двери вагона и жми «ВОЙТИ». Набито — жми много раз, следи за %.'; }
}catch(e){}
// ← r414.js:246
try{
  // learn.js steps: массив LEARN? ищем патч по plat card
  if(typeof LEARN_ZONES==='function'){ /* zones unchanged */ }
  // LEARN_SCRIPT / learn steps in learn.js
  const steps=typeof LSTEPS!=='undefined'?LSTEPS:(typeof LEARN!=='undefined'?LEARN:null);
}catch(e){}
// ← r414.js:253
// прямая правка текстов в learn.js через известный массив — ищем глобал
(function(){ try{
  // learn.js: const не экспортирует; патчим ZONES.plat.tip уже сделали.
  // UX5 tips
  if(typeof UX5_TIP==='object'&&UX5_TIP.plat) UX5_TIP.plat=['ПЛАТФОРМА','Подойди к открытой двери и жми «ВОЙТИ». Полная — жми много раз.'];
  if(typeof ZONE_TIP==='object'){ /* */ }
  // ui31 LEARN_CARD / tips table
  // monkeypatch string in ui31 via reassign if we find the object
}catch(e){} })();
// ← r414.js:264

// learn.js использует массив внутри startLearn — патчим say/tip уже через ZONES.
// Подправим подписи LEARN в learn.js: они в замыкании. Перехватим learnStart card texts via trip if needed.
{ const _sl=typeof startLearn==='function'?startLearn:null; }
// ← r414.js:270


// tip/подсказки: широкая зона у двери (не «полоска»)

// ---------- 5) ТАБЛО «ПРОБЕЙСЯ К ДВЕРИ»: тоньше линия, заметный СМЕНИТЬ, МЕНЮ+ГЕРОЙ без overlap ----------
if(typeof m5Dims==='function') HOOK.wrap('m5Dims','ui.r414_271',function(_md,k,big,lv){ const D=_md(k,big,lv); D.rl=Math.max(Math.round(1.6*k),Math.round(D.rl*.38)); D.bt=Math.max(Math.round(0.75*k),Math.round((D.bt||2*k)*.30)); return D; });
// ← r414.js:273
if(typeof m5ChangeChip==='function') HOOK.wrap('m5ChangeChip','ui.r414_274',function(_ch,pl,hy,k,pad){
      const fs=m5fs(10,k), s='СМЕНИТЬ ▾', cw=Math.round(txtW(s,fs)+14*k), ch=Math.round(Math.max(11*k,Math.min(15*k,fs*1.75)));
      const x=Math.round(pl.ix+pl.iw-pad-cw), y=Math.round(hy-ch/2);
      ctx.fillStyle=P.ink; ctx.fillRect(x-2,y-2,cw+4,ch+4);
      ctx.fillStyle='#1f6a3a'; ctx.fillRect(x,y,cw,ch);
      ctx.fillStyle='#5ad888'; ctx.fillRect(x,y,cw,Math.max(1,Math.round(k)));
      m5Lab(s,x+7*k,hy+.5,fs,'#fff','left','chip');
      // hitbox: не пересекаем МЕНЮ (верх ≥ низ LED+gap) и не лезем в LED
      const menuBot=(R414._menuBottom!=null?R414._menuBottom:pl.iy)+1;
      const hb=Math.max(26*DPR/SC,ch+2);
      let by=Math.round(hy-hb/2); if(by<Math.max(pl.iy,menuBot)) by=Math.max(pl.iy,menuBot);
      const bh=Math.max(ch+2, Math.min(hb, pl.iy+pl.ih-by));
      // если по X пересекаемся с меню — ужимаем ширину hitbox слева от меню
      let bx=x-2*k, bw=cw+4*k;
      if(R414._menuLeft!=null && bx+bw>R414._menuLeft && by<R414._menuBottom){
        bw=Math.max(ch+2, R414._menuLeft-bx-1);
      }
      buttons.push({x:bx,y:by,w:bw,h:bh,id:'routes',cb:()=>{ m5Sheet(true); SFX.ui(); }});
      R41.chip={x,y,w:cw,h:ch}; return x;
    },{replace:true,why:'A-14: ранний выход без оригинала, как в r414.js:274'});
// ← r414.js:295
if(typeof m5Menu==='function') HOOK.wrap('m5Menu','ui.r414_296',function(_mm,Y){ const {k,R,T,ledH,ms,py}=Y;
      // ОДНА кнопка home (без второго m5Reg menu / id=menu). Высота = ledH — только ряд табло.
      const fs=m5fs(8,k), lab='МЕНЮ', tw=txtW(lab,fs);
      const hh=ledH;
      const bars=Math.max(3,Math.round(ms*.28));
      let ww=Math.round(Math.max(ms, bars+4*k+tw+6*k));
      ww=Math.min(ww, Math.max(ms, Math.round(R*0.2)));
      // для map5 lab-count нужна ширина >50, если экран позволяет
      if(ww<51) ww=Math.min(51, Math.max(ms, Math.round(R*0.22)));
      const x=R-ww, y=T;
      m5Box(x,y,ww,hh,'#3a2a48',k); ctx.fillStyle='#5a4a6a'; ctx.fillRect(x,y,ww,k);
      const bw=Math.max(3,Math.round(Math.min(ww*.2,ms*.35))), bx=x+2*k, bhh=Math.max(1,Math.round(k*.9));
      ctx.fillStyle='#fffaf0';
      for(const f of [.28,.5,.72]) ctx.fillRect(bx,Math.round(y+hh*f-bhh/2),bw,bhh);
      // реальный m5Lab (не txt-cheat) внутри hitbox
      // G.labels без m5Reg — иначе map5 ловит led/lab overlap
      const lx=bx+bw+3*k;
      if(lx+tw<=x+ww-2) G.labels.push([lab,lx,y+hh/2+.5,fs,'#fffaf0','left',null]);
      else G.labels.push([lab,x+ww/2,y+hh/2+.5,Math.max(6,fs-1),'#fffaf0','center',null]);
      buttons.push({x:x,y:y,w:ww,h:hh,id:'home',cb:()=>{ SFX.ui(); toTitle(); }});
      R414._menuBottom=y+hh; R414._menuLeft=x;
    },{replace:true,why:'A-14: ранний выход без оригинала, как в r414.js:296'});
// ← r414.js:320
// pclose hitbox: не пересекаем home
if(typeof m5Picker==='function') HOOK.wrap('m5Picker','ui.r414_321',function(_mp,...__a){ let [Y,pl,plan]=__a;
      const r=_mp.apply(this,__a);
      try{
        const pc=buttons.find(b=>b.id==='pclose');
        if(pc){
          const menuBot=(R414._menuBottom!=null?R414._menuBottom:pl.iy)+1;
          if(pc.y<menuBot){ const d=menuBot-pc.y; pc.y=menuBot; pc.h=Math.max(20,pc.h-d); }
          if(R414._menuLeft!=null && pc.x+pc.w>R414._menuLeft && pc.y<R414._menuBottom){
            pc.w=Math.max(20, R414._menuLeft-pc.x-1);
          }
        }
      }catch(e){}
      return r;
    });
// ← r414.js:337
// портрет героя: бейдж «ГЕРОЙ ▾» через m5Lab внутри портрета (реальный affordance)
if(typeof m5Card==='function') HOOK.wrap('m5Card','ui.r414_338',function(_mc,Y,day,plan,idx){ const card=_mc(Y,day,plan,idx); try{ if(window.__r414NoHeroAff) return card;
      const {k}=Y, px=card.px, pyy=card.pyy, ps=card.ps;
      const pulse=.45+.55*((Math.sin((G.t||0)*3)+1)/2);
      ctx.globalAlpha=.3+pulse*.4; ctx.strokeStyle='#5ad888'; ctx.lineWidth=Math.max(1,Math.round(k));
      ctx.strokeRect(px-1,pyy-1,ps+2,ps+2); ctx.globalAlpha=1;
      const bh=Math.max(9,Math.round(ps*.28)), by=pyy+ps-bh;
      ctx.fillStyle='rgba(20,40,30,.82)'; ctx.fillRect(px,by,ps,bh);
      ctx.fillStyle='#2aa860'; ctx.fillRect(px,by,ps,Math.max(1,Math.round(k*.6)));
      const fs=Math.max(7,Math.min(m5fs(9,k),bh-2)), lab='ГЕРОЙ ▾';
      let f=fs; while(f>6&&txtW(lab,f)>ps-2) f-=.5;
      G.labels.push([lab,px+ps/2,by+bh/2,f,'#fff','center',null]);
      R414._heroPort={px,pyy,ps};
    }catch(e){} return card; });
// ← r414.js:353
// после drawMap: hitbox героя ≥51 css-px (lab-count) и покрывает бейдж
if(typeof drawMap==='function') HOOK.wrap('drawMap','ui.r414_354',function(_dm,...__a){ _dm.apply(this,__a); try{
      const hb=buttons.find(b=>b.id==='heroes'), hp=R414._heroPort;
      if(hb&&hp){ hb.x=hp.px-2; hb.y=hp.pyy-2; hb.w=Math.max(hp.ps+4,52); hb.h=Math.max(hp.ps+4,52); }
      else if(hb&&hb.w<=50){ const cx=hb.x+hb.w/2, cy=hb.y+hb.h/2; hb.w=52; hb.h=Math.max(hb.h,52); hb.x=Math.round(cx-26); hb.y=Math.round(cy-hb.h/2); }
    }catch(e){} });
// ← r414.js:362

// после внутренней подстройки xl/R41 в m5DrawRoute ещё раз прижать толщину полосы
if(typeof m5DrawRoute==='function') HOOK.wrap('m5DrawRoute','ui.r414_363',function(_mdr,Y,sy,day,plan,idx,RT,pl){
      const _md=m5Dims;
      m5Dims=function(k,big,lv){ const D=_md(k,big,lv); D.rl=Math.max(Math.round(1.6*k),Math.min(D.rl,Math.round(3.2*k))); D.bt=Math.max(Math.round(0.75*k),Math.min(D.bt,Math.round(1.4*k))); return D; };
      try{ return _mdr(Y,sy,day,plan,idx,RT,pl); } finally{ m5Dims=_md; }
    });
// ← r414.js:375

// ---------- 6) Ролик пробуждения: m5Go → intro→day→trip; без __noTut; CUTS.*.len не трогаем ----------
// Семантика: каждый real trip с карты (ПОЕХАЛИ / ЗАНОВО того же дня) → кровать → day → trip.
// resume / calm → без кровати. Прямой startDay (не m5Go) → без кровати.
// fb6 day-cut: introSeed по seed — повтор того же дня без второй «заставки дня» после bed.
// Skip обоих катов = endCut. Длины CUTS не мутируем.
if(typeof m5Go==='function') HOOK.wrap('m5Go','ui.r414_376',function(_go,...__a){ if(!(typeof m5Calm==='function'&&m5Calm())&&!save.calm) R414._wantWake=1; return _go.apply(this,__a); });
// @a14-legacy-end
