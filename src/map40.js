// map40.js — M1-11…M1-14: карта маршрута дня (§N). Ватман #141428 + сетка 8 px; кольцевая метро 24 ст. (3 ветки по 8 = дуги кольца),
// МЦК (бело-красное кольцо со шпалами, 8 пересадок), МЦД-1/2 (полосатые диаметры со стрелками-пародиями), ДОМ (дым) и ОФИС-башня (окно 14-го этажа мигает),
// маршрут дня: аура + бегущие точки ДОМ→ОФИС, остальное −40%; иконки событий 8×8 (≤3 на сегмент, «+N»); замки 5×6 (очки по тапу); ближайшая разблокировка пульсирует;
// «ТЫ ТУТ» кольцо 7/9 px + голова героя; поезд по маршруту 2.5 с (тап — пропуск). Шапка: день недели/погода/тип, новость бегущей строкой, МЕНЮ; внизу ПОЕХАЛИ.
// Подписанные кнопки: только МЕНЮ и ПОЕХАЛИ. Ветки (line0–2), ◀ ▶ (prev/next), станции (st0–7), герой (heroes) — иконки без подписей.
// Автораскладчик подписей (4 позиции, иначе скрыть) — 0 пересечений; MAP4.rects — для теста раскладки. Анимации выключаются «спокойным» режимом.
const MAP4={intro:0,introT:2.5,rects:[],pig:{t:8,x:-20},sel:-1,parts:[],lastKey:''};
function map4Calm(){ return !!save.calm; }
function map4Def(){ // станция по умолчанию: последняя сыгранная (если открыта) или первая непройденная открытая
  const li=save.lastIdx; if(li!=null&&lvOpen(Math.floor(li/8),li%8)) return li;
  for(let i=0;i<24;i++){ if(lvOpen(Math.floor(i/8),i%8)&&!(save.tbest&&save.tbest[i])) return i; } return 0; }
function map4Idx(){ return mapSel>=0?mapLine*8+mapSel:map4Def(); }
function map4Go(){ const idx=map4Idx(); save.lastIdx=idx; const w=Math.floor(idx/8), i=idx%8;
  if(i===0&&w>0&&!save.cut['line'+w]){ save.cut['line'+w]=1; store(); startCut('line',()=>startDay(idx,{resume:segResumable()}),w); } else startDay(idx,{resume:segResumable()}); }
// геометрия кольца
function map4Geo(){ const L=SA.l+6, R=W-SA.r-6, T=SA.t+4, bh=Math.max(26,44*DPR/SC), hh=bh, BH=Math.max(bh+8,40), by=H-SA.b-BH-4;
  const top=T+hh+8, bot=by-6, k=Math.max(1,Math.floor(Math.min(W/320,H/180)));
  const cy=Math.round((top+bot)/2), ry=Math.max(34,Math.round((bot-top)/2-20)), cx=Math.round((L+R)/2)-Math.round((R-L)*.08), rx=Math.round(Math.min((R-L)/2-90,ry*2.1));
  return {L,R,T,bh,hh,BH,by,top,bot,cx,cy,rx,ry,k}; }
function map4Ang(idx){ return ((idx-3.5)/24)*Math.PI*2-mapPan*Math.PI*2/3; }
function map4Pt(g,a,dr){ dr=dr||0; return {x:Math.round(g.cx+Math.cos(a)*(g.rx+dr)),y:Math.round(g.cy+Math.sin(a)*(g.ry+dr*g.ry/g.rx))}; }
function map4St(g,idx){ return map4Pt(g,map4Ang(idx)); }
function map4Out(g,idx,d){ const a=map4Ang(idx); return {x:Math.round(g.cx+Math.cos(a)*(g.rx+d)),y:Math.round(g.cy+Math.sin(a)*(g.ry+d))}; }
// «всратая» линия: точки с дрожанием 1 px на изгибах
function map4Poly(pts,col,w){ if(MAP4.seg) for(let i=0;i<pts.length-1;i++) MAP4.seg.push({a:pts[i],b:pts[i+1],hw:w/2}); ctx.fillStyle=col; for(let i=0;i<pts.length-1;i++){ const a=pts[i], b=pts[i+1], n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y))); for(let s=0;s<=n;s++){ const x=a.x+(b.x-a.x)*s/n, y=a.y+(b.y-a.y)*s/n; ctx.fillRect(Math.round(x-w/2),Math.round(y-w/2),w,w); } } }
function map4Arc(g,i0,i1,dr,n){ const out=[]; n=n||Math.max(2,Math.abs(i1-i0)*4); for(let s=0;s<=n;s++){ const t=i0+(i1-i0)*s/n; out.push(map4Pt(g,map4Ang(t),dr)); } return out; }
function map4Dots(a,b,col,ph){ if(MAP4.seg) MAP4.seg.push({a,b,hw:1}); const n=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)); ctx.fillStyle=col; for(let s=0;s<n;s++){ if(((s+(ph|0))>>1)%2) continue; ctx.fillRect(Math.round(a.x+(b.x-a.x)*s/n),Math.round(a.y+(b.y-a.y)*s/n),1,1); } }
// иконки событий 8×8 (пиксельные)
const MAP4_EVI={light:'light',puddles:'drop',promoter:'flyer',pigeons:'pigeon',construction:'cone',accident:'car',ice:'snow',controllers:'vest',scooters:'scooter',couriers:'box',coffee:'cup',lift:'lift',stairs14:'stairs',colleague:'mug',
  vend:'cup',detector:'gate',stairs:'stairs',kiosk:'kiosk',lost:'box',short:'car2',cols:'gate',gangway:'car2',terminal:'stop',transfer:'xfer',headon:'xfer',musician:'note',walkway:'xfer',repairs:'cone',service:'gate',vendp:'cup',kioskp:'kiosk',stairs2:'stairs',rain:'drop'};
function map4Icon(kind,x,y){ const f=(c,a,b,w,h)=>{ ctx.fillStyle=c; ctx.fillRect(x+a,y+b,w,h); }; f(P.ink,-1,-1,10,10); f('#2a2a48',0,0,8,8);
  switch(kind){ case 'light': f('#4a4752',2,0,4,8); f('#e8343a',3,1,2,2); f('#ffd23f',3,3,2,1); f('#3fd06a',3,5,2,2); break; case 'drop': f('#3d6ff0',3,1,2,1); f('#3d6ff0',2,2,4,3); f('#8fd8ff',1,5,6,2); f('#fff',3,3,1,1); break;
    case 'flyer': f('#fff',1,1,6,6); f('#ff4fa3',2,2,4,2); f('#4a4752',2,5,4,1); break; case 'pigeon': f('#9a9aa8',1,3,5,3); f('#6a6a7a',5,1,2,3); f('#ff8a1f',7,2,1,1); f('#ff8a1f',2,6,1,1); f('#ff8a1f',4,6,1,1); break;
    case 'cone': f('#ff7a1f',3,1,2,2); f('#fff',2,3,4,1); f('#ff7a1f',2,4,4,2); f('#4a4752',1,6,6,1); break; case 'car': f('#e8343a',1,3,6,3); f('#8fd8ff',2,2,3,1); f(P.ink,1,6,2,1); f(P.ink,5,6,2,1); f('#ffd23f',7,4,1,1); break;
    case 'car2': f('#8f98a8',0,2,8,4); f('#ffe9a8',1,3,2,2); f('#ffe9a8',5,3,2,2); f(P.ink,1,6,2,1); f(P.ink,5,6,2,1); break; case 'snow': f('#cfe8ff',3,0,2,8); f('#cfe8ff',0,3,8,2); f('#fff',1,1,1,1); f('#fff',6,6,1,1); f('#fff',6,1,1,1); f('#fff',1,6,1,1); break;
    case 'vest': f('#c8f03a',1,1,6,6); f('#ff7a1f',1,4,6,1); f('#2a2a48',3,1,2,2); break; case 'scooter': f('#3fd06a',2,1,1,5); f('#3fd06a',2,5,5,1); f('#4a4752',1,6,2,2); f('#4a4752',6,6,2,2); break;
    case 'box': f('#c49a5c',1,2,6,5); f('#7a5232',1,4,6,1); f('#7a5232',4,2,1,5); break; case 'cup': f('#fff',2,2,4,5); f('#7a5232',2,2,4,1); f('#fff',6,3,1,2); f('#d8d4e0',2,0,1,1); f('#d8d4e0',4,1,1,1); break;
    case 'mug': f('#3d6ff0',1,2,5,5); f('#fff',2,3,3,1); f('#3d6ff0',6,3,1,2); break; case 'lift': f('#9a9aa8',1,0,6,8); f('#4a4752',2,1,4,6); f('#ffd23f',3,2,2,1); f('#ffd23f',3,5,2,1); break;
    case 'stairs': f('#c8c6d4',1,6,7,1); f('#c8c6d4',3,4,5,1); f('#c8c6d4',5,2,3,1); f('#9a98a6',1,7,7,1); break; case 'gate': f('#9a9aa8',1,1,2,6); f('#9a9aa8',5,1,2,6); f('#3fd06a',2,2,1,1); f('#e8343a',3,4,3,1); break;
    case 'kiosk': f('#e8343a',1,1,6,2); f('#fff',1,3,6,4); f('#ffd23f',2,4,4,2); break; case 'stop': f('#e8343a',1,1,6,6); f('#fff',2,3,4,2); break; case 'xfer': f('#fff',1,3,6,2); f('#fff',5,2,1,4); f('#fff',2,1,1,2); break;
    case 'note': f('#ffd23f',2,5,3,2); f('#ffd23f',4,1,1,5); f('#ffd23f',5,1,2,1); break; default: f('#fff',3,3,2,2); } }
function map4Weather(kind,x,y){ const f=(c,a,b,w,h)=>{ ctx.fillStyle=c; ctx.fillRect(x+a,y+b,w,h); };
  if(kind==='rain'){ f('#c8c6d4',2,2,8,4); f('#e9e6f0',3,1,5,2); f('#3d6ff0',3,8,1,2); f('#3d6ff0',6,9,1,2); f('#3d6ff0',9,8,1,2); }
  else if(kind==='snow'){ f('#c8c6d4',2,1,8,4); f('#fff',3,7,1,1); f('#fff',6,9,1,1); f('#fff',9,7,1,1); f('#fff',4,10,1,1); }
  else if(kind==='fog'){ f('#9a98a6',1,3,10,1); f('#c8c6d4',2,5,8,1); f('#9a98a6',0,7,11,1); f('#c8c6d4',3,9,7,1); }
  else { f('#ffd23f',4,3,4,6); f('#ffd23f',3,4,6,4); f('#ffe98a',5,4,2,2); f('#ff9a1f',5,0,2,2); f('#ff9a1f',5,10,2,2); f('#ff9a1f',0,5,2,2); f('#ff9a1f',10,5,2,2); } }
function map4House(x,y,t){ const f=(c,a,b,w,h)=>{ ctx.fillStyle=c; ctx.fillRect(x+a,y+b,w,h); }; f(P.ink,-1,4,14,11); f('#c49a5c',0,5,12,9); f(P.ink,-1,0,14,1); for(let i=0;i<6;i++) f('#b0573f',5-i,i,2+i*2,1); f('#b0573f',0,4,12,1);
  f('#7a5232',9,-2,2,4); f('#ffe98a',2,7,3,3); f('#7a5232',7,9,3,5); if(!map4Calm()){ for(let k=0;k<3;k++){ const p=((t*.6+k/3)%1); ctx.globalAlpha=.7*(1-p); f('#d8d4e0',Math.round(9+Math.sin(p*6+k)*2),Math.round(-4-p*12),2,2); } ctx.globalAlpha=1; } }
function map4Office(x,y,t){ const f=(c,a,b,w,h)=>{ ctx.fillStyle=c; ctx.fillRect(x+a,y+b,w,h); }; f(P.ink,-1,-1,12,20); f('#3a3a5a',0,0,10,18); f('#5a5a7a',0,0,1,18);
  for(let r=0;r<8;r++) for(let c=0;c<3;c++){ const on=((r*3+c)*7)%5>1; f(on?'#ffe9a8':'#22223a',2+c*3,2+r*2,2,1); } if(map4Calm()||Math.floor(t*2)%2) f('#ffd23f',5,4,2,1); f('#8f98a8',3,-3,1,2); }
// аккуратный текст с тенью: регистрирует прямоугольник в раскладчике
// линии карты не пересекают подписи: отрезок (с полутолщиной) против прямоугольника (Лян–Барски)
function map4SegRect(a,b,hw,r,pad){ const e=hw+(pad||0), x0=r.x-e, y0=r.y-e, x1=r.x+r.w+e, y1=r.y+r.h+e; let t0=0,t1=1; const dx=b.x-a.x, dy=b.y-a.y;
  for(const [p,q] of [[-dx,a.x-x0],[dx,x1-a.x],[-dy,a.y-y0],[dy,y1-a.y]]){ if(p===0){ if(q<0) return false; } else { const t=q/p; if(p<0){ if(t>t1) return false; if(t>t0) t0=t; } else { if(t<t0) return false; if(t<t1) t1=t; } } } return true; }
function map4SegHit(r,pad){ for(const sg of MAP4.seg||[]) if(map4SegRect(sg.a,sg.b,sg.hw,r,pad==null?1:pad)) return true; return false; }
function map4Fit(r,used){ return map4LabelFits(r,used)&&!map4SegHit(r); }
// МЦД: октилинейная трасса (горизонталь — 45° — горизонталь внутри кольца, над/под центром — 45° — горизонталь)
const MCK4R=-13;
const MCD4P=[{yl:.5,ym:-.5,yr:-.5},{yl:-.5,ym:.5,yr:.5}];
// y выхода к краю карты — в промежутке между подписями станций этой стороны (станции крутятся вместе с веткой)
function map4Gap(g,side,f){ const bands=[]; for(let i=0;i<24;i++){ const a=map4Ang(i); if(Math.cos(a)*side>.3){ const y=map4St(g,i).y; bands.push([Math.round(y-4.5),Math.round(y-4.5)+9]); } } const want=Math.round(g.cy+f*g.ry); let best=want, bc=1e9;
  for(let y=Math.max(g.top+3,want-Math.round(g.ry*.3));y<=Math.min(g.bot-3,want+Math.round(g.ry*.3));y++){ let n=0; for(const [y0,y1] of bands) if(y+4.5>y0&&y-4.5<y1) n++; const c=n*1000+Math.abs(y-want); if(c<bc){ bc=c; best=y; } } return best; }
function map4Mcd(g,k){ const q=MCD4P[k], {L,R,cx,cy,rx,ry,top,bot}=g, Y=f=>clamp(Math.round(cy+f*ry),top+3,bot-3), yl=clamp(map4Gap(g,-1,q.yl),top+3,bot-3), ym=Y(q.ym), yr=clamp(map4Gap(g,1,q.yr),top+3,bot-3), d1=Math.abs(ym-yl), d2=Math.abs(yr-ym),
    xe=Math.round(cx-Math.max(28,Math.min(80,rx*.46))), xb1=xe-d1, xb2=Math.round(cx+rx*.62)-d2;
  return [{x:L-8,y:yl},{x:xb1,y:yl},{x:xe,y:ym},{x:xb2,y:ym},{x:xb2+d2,y:yr},{x:R+8,y:yr}]; }
function map4LabelFits(r,used){ for(const u of used) if(r.x<u.x+u.w&&r.x+r.w>u.x&&r.y<u.y+u.h&&r.y+r.h>u.y) return false; return true; }
// новость бегущей строкой: рисуем на текстовом слое с обрезкой своей полосой (после основного рендера)
{ const _r=render; render=function(){ MAP4.newsClip=null; _r.apply(this,arguments); const n=MAP4.newsClip; if(G.scene==='map'&&n&&!(typeof HS!=='undefined'&&HS.open)&&typeof tctx!=='undefined'){ tctx.save(); tctx.beginPath(); tctx.rect(n.x0*SC,(n.y-8)*SC,(n.x1-n.x0)*SC,16*SC); tctx.clip(); txt(n.s,n.lx,n.y,7,'#ffd23f','left',P.ink); tctx.restore(); } }; }
// вход на карту: поезд по маршруту дня 2.5 с; любой тап — пропуск
{ const _tm=toMap; toMap=function(){ const r=_tm.apply(this,arguments); MAP4.intro=map4Calm()?0:MAP4.introT; const d=map4Def(); if(mapSel<0){ mapLine=Math.floor(d/8); mapPan=mapLine; } return r; }; }
addEventListener('pointerdown',()=>{ if(G.scene==='map') MAP4.intro=0; },true);
