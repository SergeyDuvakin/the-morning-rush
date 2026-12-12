// ================= p_tune.js — домен «тюнинг» =================
// Домен: tune — панель тюнинга lil-gui поверх игры. Пункты ТЗ: A-17 (расширение A-10).
// Правило домена (A-04): только HOOK.* — без старых алиас-обёрток глобалов; ядро не трогает вообще (свой DOM поверх canvas).
// Строится ТОЛЬКО при ?debug=1 (тот же флаг, что открывает панель ошибок A-10): тогда динамическим <script> грузится
// vendor/lil-gui.umd.min.js (lil-gui 0.21.0, MIT, глобал lil). Без флага — ни запроса к vendor/, ни глобала lil, TUNE = TUNE_DEFAULT.
// Папки — по первым сегментам путей TUNE (feel, feel/sq, …), свёрнуты; на S4 панель прокручивается (max-height по экрану), touchStyles.
// Кнопки: «📋 Copy JSON» (TUNE.json() → clipboard.writeText, при отказе prompt — как A-10), «↺ Сброс к умолчанию», «📥 Загрузить из буфера».
// JSON — в формате конфига {"feel":{"hit_heavy":5,…}} (вставляется в TUNE_DEFAULT как есть), а не служебный формат gui.save().
// Значок ⚙ слева: двойной тап прячет/показывает панель (в поездке, чтобы не закрывать экран). Касания панели в игру не проходят.
'use strict';
P_MOD.tune={items:['A-17'],file:'p_tune.js'};
const TUNE_UI={gui:null,lib:'off',copied:null,loaded:null,shown:true,gear:null,taps:0,LIB:'vendor/lil-gui.umd.min.js'};
window.TUNE_UI=TUNE_UI;
function tuneErr(s){ try{ HOOK.err.push({kind:'tune',msg:'HOOK tune: '+s,t:Math.round(performance.now())}); }catch(e){ console.warn('tune: '+s); } }
function tuneLib(cb){ if(window.lil&&lil.GUI){ TUNE_UI.lib='ok'; return cb(); }
  const s=document.createElement('script'); TUNE_UI.lib='loading';
  s.src=TUNE_UI.LIB+'?v='+((typeof BUILD!=='undefined'&&BUILD.ver)||'0');
  s.onload=()=>{ TUNE_UI.lib=window.lil&&lil.GUI?'ok':'bad'; if(TUNE_UI.lib==='ok') cb(); else tuneErr('lil.GUI нет после загрузки'); };
  s.onerror=()=>{ TUNE_UI.lib='err'; tuneErr('не загрузился '+TUNE_UI.LIB); };
  document.head.appendChild(s); }
function tuneSync(){ if(TUNE_UI.gui) TUNE_UI.gui.controllersRecursive().forEach(c=>c.updateDisplay()); }
function tuneAsk(title,text){ try{ return window.prompt(title,text); }catch(e){ return null; } }
function tuneCopy(){ const t=TUNE.json(); const fb=()=>{ const r=tuneAsk('Скопируй JSON тюнинга:',t); TUNE_UI.copied=r===null?'fail':'prompt'; };
  try{ if(navigator.clipboard&&navigator.clipboard.writeText) return navigator.clipboard.writeText(t).then(()=>{ TUNE_UI.copied='clipboard'; },fb); fb(); }catch(e){ fb(); } }
function tuneApplyText(s){ let o=null; try{ o=JSON.parse(s); }catch(e){ TUNE_UI.loaded='bad'; return 0; } const n=TUNE.load(o); tuneSync(); TUNE_UI.loaded=n; return n; }
function tunePaste(){ const fb=()=>{ const s=tuneAsk('Вставь JSON тюнинга:',''); if(s) tuneApplyText(s); else TUNE_UI.loaded='fail'; };
  try{ if(navigator.clipboard&&navigator.clipboard.readText) return navigator.clipboard.readText().then(s=>{ if(!tuneApplyText(s)) fb(); },fb); fb(); }catch(e){ fb(); } }
function tuneReset(){ TUNE.reset(); tuneSync(); }
function tuneFit(){ const g=TUNE_UI.gui; if(!g) return; const el=g.domElement; el.style.maxHeight=Math.max(120,innerHeight-8)+'px'; }
function tuneShow(on){ TUNE_UI.shown=on; if(TUNE_UI.gui) TUNE_UI.gui.show(on); }
function tuneBuild(){
  const B=typeof BUILD!=='undefined'?BUILD.ver:'?';
  const gui=new lil.GUI({title:'ТЮНИНГ · v'+B,touchStyles:true,width:230}); TUNE_UI.gui=gui;
  const el=gui.domElement; el.id='tune-gui'; Object.assign(el.style,{top:'4px',right:'4px',overflowY:'auto',zIndex:'40',touchAction:'pan-y'});
  for(const ev of ['pointerdown','pointermove','pointerup','pointercancel','keydown','keyup','contextmenu','wheel','touchstart','touchmove']) el.addEventListener(ev,e=>e.stopPropagation(),{passive:true});
  const F={};
  for(const p of TUNE.paths()){ const s=p.split('.'), m=TUNE.meta[p]; let f=gui, key='';
    for(let i=0;i<s.length-1;i++){ key+=(key?'.':'')+s[i]; if(!F[key]){ F[key]=f.addFolder(s[i]); F[key].close(); } f=F[key]; }
    const holder=TUNE.getIn(TUNE.v,s.slice(0,-1).join('.'));
    const c=f.add(holder,s[s.length-1],m.min,m.max,m.step); c.onChange(v=>{ TUNE.set(p,v); }); }
  TUNE_UI.folders=F;
  const A={copy:tuneCopy,reset:tuneReset,paste:tunePaste};
  gui.add(A,'copy').name('📋 Copy JSON'); gui.add(A,'reset').name('↺ Сброс к умолчанию'); gui.add(A,'paste').name('📥 Загрузить из буфера');
  tuneFit(); window.addEventListener('resize',tuneFit);
  const gb=document.createElement('div'); gb.id='tune-gear'; gb.textContent='⚙'; TUNE_UI.gear=gb;
  Object.assign(gb.style,{position:'fixed',left:'2px',top:'42%',width:'28px',height:'28px',lineHeight:'28px',textAlign:'center',font:'18px sans-serif',color:'#ffe9a8',background:'rgba(18,12,24,.7)',borderRadius:'6px',zIndex:'41',userSelect:'none',touchAction:'manipulation'});
  let last=0; gb.addEventListener('pointerdown',e=>{ e.stopPropagation(); const t=performance.now(); if(t-last<400){ tuneShow(!TUNE_UI.shown); last=0; } else last=t; });
  for(const ev of ['pointerup','pointermove','pointercancel']) gb.addEventListener(ev,e=>e.stopPropagation());
  document.body.appendChild(gb); }
if(TUNE.debug){ const go=()=>tuneLib(tuneBuild); if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',go); else setTimeout(go,0); }
