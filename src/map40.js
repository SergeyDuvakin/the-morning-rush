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
// иконки событий 8×8 (пиксельные)
const MAP4_EVI={light:'light',puddles:'drop',promoter:'flyer',pigeons:'pigeon',construction:'cone',accident:'car',ice:'snow',controllers:'vest',scooters:'scooter',couriers:'box',coffee:'cup',lift:'lift',stairs14:'stairs',colleague:'mug',
  vend:'cup',detector:'gate',stairs:'stairs',kiosk:'kiosk',lost:'box',short:'car2',cols:'gate',gangway:'car2',terminal:'stop',transfer:'xfer',headon:'xfer',musician:'note',walkway:'xfer',repairs:'cone',service:'gate',vendp:'cup',kioskp:'kiosk',stairs2:'stairs',rain:'drop'};
// МЦД: октилинейная трасса (горизонталь — 45° — горизонталь внутри кольца, над/под центром — 45° — горизонталь)
const MCK4R=-13;
const MCD4P=[{yl:.5,ym:-.5,yr:-.5},{yl:-.5,ym:.5,yr:.5}];
// новость бегущей строкой: рисуем на текстовом слое с обрезкой своей полосой (после основного рендера)
{ const _r=render; render=function(){ MAP4.newsClip=null; _r.apply(this,arguments); const n=MAP4.newsClip; if(G.scene==='map'&&n&&!(typeof HS!=='undefined'&&HS.open)&&typeof tctx!=='undefined'){ tctx.save(); tctx.beginPath(); tctx.rect(n.x0*SC,(n.y-8)*SC,(n.x1-n.x0)*SC,16*SC); tctx.clip(); txt(n.s,n.lx,n.y,7,'#ffd23f','left',P.ink); tctx.restore(); } }; }
// вход на карту: поезд по маршруту дня 2.5 с; любой тап — пропуск
{ const _tm=toMap; toMap=function(){ const r=_tm.apply(this,arguments); MAP4.intro=map4Calm()?0:MAP4.introT; const d=map4Def(); if(mapSel<0){ mapLine=Math.floor(d/8); mapPan=mapLine; } return r; }; }
addEventListener('pointerdown',()=>{ if(G.scene==='map') MAP4.intro=0; },true);
