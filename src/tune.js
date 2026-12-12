// ================= tune.js — реестр чисел TUNE (A-17, ТЗ v2.4) =================
// TUNE.reg(путь, значение, {min,max,step}) — модуль регистрирует своё число; путь «домен.ключ[.ключ]» (папки панели — по сегментам).
// TUNE_DEFAULT — значения на сайте (то, что получает игрок). «В конфиг» = вставить JSON из «Copy JSON» сюда коммитом пункта.
// Значения панели живут в localStorage['davka_tune'] и применяются ТОЛЬКО при ?debug=1. Сейв davka_v1 не трогаем никогда.
//   TUNE.get(путь) · TUNE.set(путь,v) (clamp по min/max, в debug — в localStorage) · TUNE.reset() · TUNE.json() · TUNE.load(obj) · TUNE.paths()
'use strict';
const TUNE_DEFAULT={
 feel:{hit_light:3,hit_heavy:5,boss_hit:2,crush:4,combo:5,
  sq:{hit_light:.85,hit_heavy:.7,hurt:.75,land:1.4,jump:1.35,boss_hit:.85,takeoff:.7,shove:.8,crowd:.7,hic:.85,boss_land:1.3}}
};
const TUNE=(function(){
  const T={v:JSON.parse(JSON.stringify(TUNE_DEFAULT)),meta:{},KEY:'davka_tune',debug:/[?&]debug=1(&|$)/.test(location.search),ls:null,applied:0};
  const seg=p=>String(p).split('.');
  function getIn(o,p){ for(const k of seg(p)){ if(o==null||typeof o!=='object') return undefined; o=o[k]; } return o; }
  function setIn(o,p,v){ const s=seg(p); for(let i=0;i<s.length-1;i++){ if(!o[s[i]]||typeof o[s[i]]!=='object') o[s[i]]={}; o=o[s[i]]; } o[s[s.length-1]]=v; }
  T.getIn=getIn;
  T.clamp=function(p,x){ const m=T.meta[p]; x=+x; if(!isFinite(x)) return m?m.def:0; if(m){ if(m.min!=null) x=Math.max(m.min,x); if(m.max!=null) x=Math.min(m.max,x); } return x; };
  T.reg=function(p,val,o){ o=o||{}; const d=getIn(TUNE_DEFAULT,p), def=typeof d==='number'?d:+val;
    if(typeof d!=='number') setIn(TUNE_DEFAULT,p,def);
    const had=T.meta[p]; T.meta[p]={def:def,min:o.min,max:o.max,step:o.step};
    if(had&&typeof getIn(T.v,p)==='number') setIn(T.v,p,T.clamp(p,getIn(T.v,p)));
    if(typeof getIn(T.v,p)!=='number') setIn(T.v,p,def);
    if(T.debug&&T.ls&&!had){ const x=getIn(T.ls,p); if(typeof x==='number'&&isFinite(x)){ setIn(T.v,p,T.clamp(p,x)); T.applied++; } }
    return getIn(T.v,p); };
  T.get=function(p){ const x=getIn(T.v,p); return typeof x==='number'?x:getIn(TUNE_DEFAULT,p); };
  T.persist=function(){ if(!T.debug) return false; try{ localStorage.setItem(T.KEY,JSON.stringify(T.v)); return true; }catch(e){ return false; } };
  T.set=function(p,x){ x=T.clamp(p,x); setIn(T.v,p,x); T.persist(); return x; };
  /* сброс на месте: панель держит ссылки на вложенные объекты T.v */
  T.reset=function(){ for(const p in T.meta) setIn(T.v,p,T.meta[p].def); if(T.debug){ try{ localStorage.removeItem(T.KEY); }catch(e){} } return T.v; };
  T.json=function(){ return JSON.stringify(T.v); };
  T.load=function(obj){ let n=0; if(!obj||typeof obj!=='object') return 0; for(const p in T.meta){ const x=getIn(obj,p); if(typeof x==='number'&&isFinite(x)){ setIn(T.v,p,T.clamp(p,x)); n++; } } T.persist(); return n; };
  T.paths=function(){ return Object.keys(T.meta); };
  if(T.debug){ try{ const s=localStorage.getItem(T.KEY); if(s) T.ls=JSON.parse(s); }catch(e){ T.ls=null; } }
  /* все числа TUNE_DEFAULT зарегистрированы сразу (без границ); модуль потом уточняет min/max/step своим TUNE.reg */
  (function walk(o,pre){ for(const k in o){ const p=pre?pre+'.'+k:k; if(typeof o[k]==='number') T.reg(p,o[k]); else if(o[k]&&typeof o[k]==='object') walk(o[k],p); } })(TUNE_DEFAULT,'');
  return T; })();
window.TUNE=TUNE; window.TUNE_DEFAULT=TUNE_DEFAULT;
