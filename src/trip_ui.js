'use strict';
// ================= ПОЕЗДКА: сцены-финалы, результат, карта с кривой открытий, хуки в цикл =================
CUTS.tripwin={len:4,start:c=>{ c.g=ri(0,3); },draw:(t,c)=>{ ctx.fillStyle='#8ac8f0'; ctx.fillRect(0,0,W,H); ctx.fillStyle='#bfe0ff'; ctx.fillRect(0,H*.3,W,H*.1);
  // город и офис
  for(let i=0;i<8;i++){ const x=i*W/7-20, hh=40+(i*37)%60; ctx.fillStyle=i%2?'#7a7a9a':'#8a8aa8'; ctx.fillRect(x,H*.72-hh,W/8,hh); }
  const ox=W*.72; ctx.fillStyle=P.ink; ctx.fillRect(ox-2,H*.18-2,W*.22+4,H*.56); ctx.fillStyle='#c8c0d8'; ctx.fillRect(ox,H*.18,W*.22,H*.54); ctx.fillStyle='#ffe9a8'; for(let y=H*.22;y<H*.66;y+=14) for(let x=ox+6;x<ox+W*.2;x+=14) ctx.fillRect(Math.round(x),Math.round(y),8,8);
  G.labels.push(['ОФИС',ox+W*.11,H*.15,9,P.ink,'center','#fff']); ctx.fillStyle='#6a6070'; ctx.fillRect(0,H*.72,W,H*.28);
  const k=Math.min(1,t/2.6); spr(heroSpec(heroId),k<1?'walk':'cheer',Math.floor(t*12)%(k<1?8:4),'norm',W*.08+k*(W*.62),H*.9,false,1.2);
  const mm=Math.max(0,59-Math.ceil(TR.tLeft/TR.tTotal*20)); G.labels.push(['УСПЕЛ! 08:'+String(mm).padStart(2,'0'),W/2,H*.12,16*ease(t*2),P.edge]);
  sub(['Начальник даже не заметил. Обидно.','Пропуск пикнул с первого раза. Праздник.','Кофе в офисе бесплатный. Почти.','Коллеги: «Ты чего такой помятый?»'][c.g]); }};
CUTS.late={len:3.5,start:c=>{ SFX.alarm(); },draw:(t,c)=>{ ctx.fillStyle='#2a1020'; ctx.fillRect(0,0,W,H); const cx=W/2, cy=H*.42; disc(ctx,cx,cy,44,44,P.ink); disc(ctx,cx,cy,40,40,'#fff8e8');
  ctx.strokeStyle=P.ink; ctx.lineWidth=3; ctx.beginPath(); ctx.moveTo(cx,cy); ctx.lineTo(cx,cy-30); ctx.moveTo(cx,cy); ctx.lineTo(cx-20,cy); ctx.stroke(); if(Math.floor(t*8)%2) G.labels.push(['ДЗЫНЬ!',cx+60,cy-30,12,P.edge]);
  G.labels.push(['09:00 — ОПОЗДАЛ',W/2,H*.12,15,'#ff6a6a']); sub('Начальник смотрит на часы. Потом на тебя. Потом снова на часы.'); }};
CUTS.depot={len:4,start:c=>{ SFX.ko(); },draw:(t,c)=>{ ctx.fillStyle='#14101c'; ctx.fillRect(0,0,W,H); for(let i=0;i<3;i++){ const y=H*.3+i*34; ctx.fillStyle='#3a4a5a'; ctx.fillRect(-20+i*30-t*10,y,W*.8,24); ctx.fillStyle='#ffe9a830'; for(let x=0;x<W*.8;x+=24) ctx.fillRect(-14+i*30-t*10+x,y+4,14,8); }
  spr(heroSpec(heroId),'sit',0,'ko',W*.5,H*.86,false,1.2); G.labels.push(['Z z z',W*.5+24,H*.6,10,'#9cf']); G.labels.push(['УЕХАЛ В ДЕПО',W/2,H*.12,15,'#9cf']); sub('Проснулся от тишины. Механик: «Ты кто?»'); }};
CUTS.escwin={len:2.5,draw:(t,c)=>{ ctx.fillStyle='#1d3a2a'; ctx.fillRect(0,0,W,H); spr(heroSpec(heroId),'cheer',Math.floor(t*10)%4,'norm',W/2,H*.8,false,1.4); G.labels.push(['ВЫРВАЛСЯ! '+TR.escT.toFixed(1)+' с',W/2,H*.2,15,P.neonLime]); }};
CUTS.esclose={len:2.5,draw:(t,c)=>{ ctx.fillStyle='#2a1020'; ctx.fillRect(0,0,W,H); spr(heroSpec(heroId),'hurt',0,'hurt',W/2,H*.8,false,1.4); G.labels.push(['ДВЕРИ ЗАКРЫЛИСЬ…',W/2,H*.2,15,'#ff6a6a']); sub('Едешь дальше. Зато тепло.'); }};
// финал из tripUpdate → катсцена → результат
const _tripUpd=tripUpdate;
// ---------- результат ----------
// кнопка-иконка «карта» (сложенная карта, без подписи)
function mapIconBtn(x,y,s,cb,id){ ctx.fillStyle=P.ink; ctx.fillRect(x-2,y-2,s+4,s+4); ctx.fillStyle='#8a3ad8'; ctx.fillRect(x,y,s,s-3); ctx.fillStyle=shade('#8a3ad8',-.35); ctx.fillRect(x,y+s-3,s,3);
  const k=Math.max(1,Math.floor(s/14)), w=10*k, h=8*k, ix=Math.round(x+s/2-w/2), iy=Math.round(y+s/2-h/2-1); ctx.fillStyle='#f1e8d4'; ctx.fillRect(ix,iy,w,h); ctx.fillStyle='#c9bb9a'; ctx.fillRect(ix+Math.round(w/3),iy,k,h); ctx.fillRect(ix+Math.round(2*w/3),iy,k,h); ctx.fillStyle='#e8354a'; ctx.fillRect(ix+2*k,iy+2*k,2*k,2*k); ctx.fillStyle='#2aa860'; ctx.fillRect(ix+w-4*k,iy+h-4*k,2*k,2*k);
  buttons.push({x,y,w:s,h:s,id,icon:1,cb:()=>{SFX.ui(); haptic('select'); cb();}}); }
// ---------- карта: станции по очкам + кривая открытий ----------
function stationLocs(idx){ const z=stationTrip(idx); const s=new Set(); for(const q of z){ if(q.k==='gate'){ s.add('турникеты'); if(q.vend) s.add('автомат кофе'); if(q.detector) s.add('рамка'); if(q.turnboss) s.add('турникет-мутант'); }
  if(q.k==='esc') s.add(q.mode==='stairs'?'лестница':'эскалатор'); if(q.k==='plat'){ if(q.short) s.add('короткий поезд'); if(q.babatank) s.add('Бабушка-Танк'); }
  if(q.k==='car'){ if(q.terminal) s.add('конечная'); if(q.controller) s.add('контролёр'); if(q.gangway) s.add('тамбур'); }
  if(q.k==='passage'){ s.add(q.title==='ПОДЗЕМНЫЙ ПЕРЕХОД'?'переход':'пересадка'); for(const f of q.feat) s.add({kiosk:'ларьки',musician:'музыкант',walkway:'траволатор',repairs:'ремонт',service:'служебка',lost:'бюро находок',vendp:'автомат'}[f]); if(q.flow==='headon') s.add('узкий проход'); }
  if(q.k==='exitz'&&q.rain) s.add('дождь'); } return [...s]; }
// ---------- хуки в главный цикл ----------
window.wantsStick=()=>(G.scene==='trip')&&!paused;
window.onBack=()=>{ if(G.scene==='trip'){ paused=!paused; } else if(G.scene==='map') toTitle(); else if(G.scene==='result') toMap(); };
const _update=update; update=function(dt){ if(G.scene!=='trip') return _update(dt); G.t+=dt; musicTick(); input.events=input.events||[]; if(portrait){ input.events.length=0; return; } tripUpdate(dt); input.events.length=0; };
const _render=render; render=function(){ if(G.scene!=='trip'||portrait) return _render();
  clearText(); ctx.setTransform(1,0,0,1,0,0); ctx.imageSmoothingEnabled=false; floorBand(); drawTrip();
  for(const l of G.labels){ if(l[8]!==undefined&&typeof labOcc==='function'&&labOcc(l)) continue; const o=(l[6]===undefined||l[6]===0)?'#1a1020':l[6]; txt(l[0],l[1],l[2],l[3],l[4],l[5]||'center',o,900,l[7]); } };
