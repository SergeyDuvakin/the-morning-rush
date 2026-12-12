// ================= p_debug.js — домен «отладка» =================
// Домен: debug — скрытая панель ошибок и окружения. Пункты ТЗ: A-10.
// Правило домена (A-04): только HOOK.* — без старых алиас-обёрток глобалов (DOM-слушатели error/unhandledrejection/pointerdown — свои).
// Открытие: 5 тапов за 3 с по строке версии на титуле или ?debug=1. Только на титуле, в поездке недоступна. Сети нет.
// Показывает BUILD.ver/commit/date, userAgent (до 80), окно, visualViewport, DPR, SC, SA, режим (вкладка/standalone), размер сейва,
// последние 10 __errs и 10 HOOK.err. Кнопки: КОПИРОВАТЬ (clipboard.writeText, при отказе — prompt), ХИТБОКСЫ (рамки buttons,
// UX5.rects и зон дверей поверх кадра до перезагрузки), ЕЩЁ (следующая страница, если текст не влез), ЗАКРЫТЬ.
// Текст переносится по словам (длинные слова — по буквам), что не влезло — на следующую страницу: ничего не режется.
'use strict';
P_MOD.debug={items:['A-10'],file:'p_debug.js'};
const DBG={open:false,hit:false,page:0,taps:[],TAPS:5,WIN:3000,verRect:null,layout:null,copied:null};
window.DBG=DBG;
(function(){ const E=()=>(window.__errs=window.__errs||[]);
  window.addEventListener('error',e=>{ E().push(('window.error: '+(e.message||String(e.error||''))+(e.filename?' @'+String(e.filename).split('/').pop().split('?')[0]+':'+e.lineno:'')).slice(0,200)); });
  window.addEventListener('unhandledrejection',e=>{ const r=e.reason; E().push(('unhandledrejection: '+String(r&&(r.stack||r.message)||r)).slice(0,200)); });
  window.addEventListener('pointerdown',e=>{ if(DBG.open||G.scene!=='title'||!DBG.verRect) return; const [x,y]=toIn(e.clientX,e.clientY), R=DBG.verRect;
    if(x<R.x||x>R.x+R.w||y<R.y||y>R.y+R.h){ DBG.taps.length=0; return; }
    const t=performance.now(); DBG.taps=DBG.taps.filter(q=>t-q<=DBG.WIN); DBG.taps.push(t);
    if(DBG.taps.length>=DBG.TAPS){ DBG.taps.length=0; dbgOpen(); } });
  if(/[?&]debug=1(&|$)/.test(location.search)) DBG.open=true; })();
function dbgOpen(){ DBG.open=true; DBG.page=0; }
function dbgClose(){ DBG.open=false; DBG.page=0; }
function dbgInfo(){ const B=typeof BUILD!=='undefined'?BUILD:{ver:FB6.ver,commit:'?',date:'?'}; const vv=window.visualViewport;
  let sz=0; try{ sz=new TextEncoder().encode(JSON.stringify(save)).length; }catch(e){ sz=-1; }
  const sa=(()=>{ try{ return window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true; }catch(e){ return false; } })();
  const errs=(window.__errs||[]).slice(-10), he=(HOOK.err||[]).slice(-10).map(e=>e.msg);
  const L=['ВЕРСИЯ '+B.ver+' · commit '+B.commit+' · сборка '+B.date+' · платформа '+(typeof PLATFORM!=='undefined'?PLATFORM.id:'?'),
    'UA '+String(navigator.userAgent).slice(0,80),
    'ОКНО '+innerWidth+'×'+innerHeight+' · VV '+(vv?Math.round(vv.width)+'×'+Math.round(vv.height):'нет')+' · DPR '+DPR+' · SC '+SC+' · W×H '+W+'×'+H,
    'SA l'+SA.l+' t'+SA.t+' r'+SA.r+' b'+SA.b+' · РЕЖИМ '+(sa?'standalone (экран «Домой»)':'вкладка')+' · СЕЙВ '+(sz/1024).toFixed(1)+' КБ',
    '__errs ('+(window.__errs||[]).length+', последние '+errs.length+'):'].concat(errs.length?errs.map(s=>'· '+s):['· нет'],
    ['HOOK.err ('+(HOOK.err||[]).length+', последние '+he.length+'):'],he.length?he.map(s=>'· '+s):['· нет']);
  return L; }
function dbgWrap(s,maxW,fs){ const out=[]; let cur='';
  const push=w=>{ // слово длиннее строки — режем по буквам на куски, не теряя символов
    while(txtW(w,fs)>maxW){ let n=w.length; while(n>1&&txtW(w.slice(0,n),fs)>maxW) n--; out.push(w.slice(0,n)); w=w.slice(n); } return w; };
  for(const w0 of String(s).split(' ')){ const t=cur?cur+' '+w0:w0; if(txtW(t,fs)<=maxW){ cur=t; continue; } if(cur) out.push(cur); cur=push(w0); }
  if(cur) out.push(cur); return out; }
function dbgText(){ return 'ДАВКА ДО РАБОТЫ — панель ошибок\n'+dbgInfo().join('\n'); }
function dbgCopy(){ const t=dbgText(); const fb=()=>{ try{ window.prompt('Скопируй текст панели:',t); DBG.copied='prompt'; }catch(e){ DBG.copied='fail'; } };
  try{ if(navigator.clipboard&&navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(()=>{ DBG.copied='clipboard'; },fb); else fb(); }catch(e){ fb(); } }
function dbgDraw(){ G.labels.length=0; buttons.length=0; if(typeof UX5!=='undefined') UX5.rects=[];
  ctx.fillStyle='rgba(18,12,24,.88)'; ctx.fillRect(0,0,W,H);
  const x0=SA.l+6, y0=SA.t+6, w=W-SA.l-SA.r-12, h=H-SA.t-SA.b-12, fs=Math.max(7,MINPX()), lh=Math.ceil(fs*1.4), hh=Math.ceil(fs*1.9);
  ctx.fillStyle='#120c18'; ctx.fillRect(x0-2,y0-2,w+4,h+4); ctx.fillStyle='#241c38'; ctx.fillRect(x0,y0,w,h); ctx.fillStyle='#4a3a78'; ctx.fillRect(x0,y0,w,hh);
  const B=typeof BUILD!=='undefined'?BUILD:{ver:FB6.ver};
  G.labels.push(['ПАНЕЛЬ ОШИБОК · v'+B.ver,x0+8,y0+hh/2,fs,'#ffe9a8','left']);
  const bh=Math.round(Math.max(fs*2.2,30*DPR/SC)), by=y0+h-bh-6, mw=w-16;
  const lines=[]; for(const s of dbgInfo()) for(const l of dbgWrap(s,mw,fs)) lines.push(l);
  const top=y0+hh+4, per=Math.max(1,Math.floor((by-6-top)/lh)), pages=Math.max(1,Math.ceil(lines.length/per)); if(DBG.page>=pages) DBG.page=0;
  const shown=lines.slice(DBG.page*per,DBG.page*per+per);
  shown.forEach((l,i)=>G.labels.push([l,x0+8,top+lh*i+lh/2,fs,/^(__errs|HOOK\.err)/.test(l)?'#ffd23f':'#e8e0ff','left']));
  if(pages>1) G.labels.push(['стр. '+(DBG.page+1)+'/'+pages,x0+w-8,y0+hh/2,fs,'#ffe9a8','right']);
  const bs=[['КОПИРОВАТЬ','#2a7a5a','dbg_copy',dbgCopy],['ХИТБОКСЫ'+(DBG.hit?' ✓':''),'#8a3ad8','dbg_hit',()=>{ DBG.hit=!DBG.hit; }]];
  if(pages>1) bs.push(['ЕЩЁ ▶','#3a6ad8','dbg_more',()=>{ DBG.page=(DBG.page+1)%pages; }]);
  bs.push(['ЗАКРЫТЬ','#a83a4a','dbg_close',dbgClose]);
  const gap=6, bw=Math.floor((w-16-gap*(bs.length-1))/bs.length); bs.forEach((b,i)=>bigBtn(b[0],x0+8+i*(bw+gap),by,bw,bh,b[1],b[3],b[2],Math.min(10,fs)));
  buttons.unshift({x:0,y:0,w:W,h:H,id:'dbg_block',cb:()=>{}}); /* под панелью ничего не нажимается */
  let maxW=0; for(const l of shown) maxW=Math.max(maxW,txtW(l,fs)); const bmax=Math.max(...bs.map(b=>txtW(b[0],Math.min(10,fs))));
  DBG.layout={x0,y0,w,h,fs,lh,per,pages,lines:lines.length,shown:shown.length,maxW,mw,bw,bmax,bh,by,bottom:top+lh*shown.length}; }
function dbgHit(){ ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.lineWidth=1;
  ctx.strokeStyle='#ff00ff'; for(const b of buttons) ctx.strokeRect(Math.round(b.x)+.5,Math.round(b.y)+.5,Math.max(1,Math.round(b.w)-1),Math.max(1,Math.round(b.h)-1));
  if(typeof UX5!=='undefined'&&UX5.rects){ ctx.strokeStyle='#00e5ff'; for(const r of UX5.rects) if(r&&isFinite(r.x)) ctx.strokeRect(Math.round(r.x)+.5,Math.round(r.y)+.5,Math.max(1,Math.round(r.w)-1),Math.max(1,Math.round(r.h)-1)); }
  if(G.scene==='trip'&&TR.z){ const z=TR.z, dx=typeof R414_DOOR_X!=='undefined'?R414_DOOR_X:16; ctx.strokeStyle='#5aff8c';
    const ds=(z.doors||[]).map(d=>d.x).concat(z.doorX!=null?[z.doorX]:[]); for(const x of ds) ctx.strokeRect(Math.round(x-dx-G.cam)+.5,Math.round(z.y0)+.5,dx*2,Math.max(1,Math.round(z.y1-z.y0))); }
  ctx.restore(); }
HOOK.wrap('drawTitle','debug.panel',function(orig,...a){ const r=orig(...a);
  const s='v'+(typeof BUILD!=='undefined'?BUILD.ver:FB6.ver), f=Math.max(6,MINPX()), tw=txtW(s,f), x1=W-SA.r-8, y=H-SA.b-8;
  DBG.verRect={x:x1-tw-8,y:y-f-6,w:tw+16,h:f*2+12};
  if(DBG.open&&G.scene==='title') dbgDraw(); return r; });
HOOK.wrap('render','debug.hit',function(orig,...a){ if(DBG.open&&G.scene!=='title') dbgClose(); const r=orig(...a); if(DBG.hit) dbgHit(); return r; });
