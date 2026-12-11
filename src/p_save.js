// ================= p_save.js — домен «сейв» =================
// Домен: save — схема сейва v3, единый прогон миграций. Пункты ТЗ: A-06.
// Правило домена (A-04): только HOOK.* — без старых алиас-обёрток глобалов.
// SAVE_MIG[n] переводит sv n → n+1 и идемпотентен; saveMigrate(s) гоняет шаги от s.sv до SAVE_SV. Шаги не удаляем,
// пока жива хоть одна фикстура старого сейва (test/fixtures/save_*.json). save.v остаётся 1 (core.js:148 берёт только v===1).
// Схема полей — docs/SAVE_SCHEMA.md (tools/savefields.py). Мёртвые поля не удаляем (раздел I).
'use strict';
P_MOD.save={items:['A-06'],file:'p_save.js'};
const SAVE_SV=3;
const SAVE_MIG=[];
// 1 → 2 (сейвы до схемы M1-8, без sv): схема v2 — migrate4 (save4.js:5, с обёрткой rt41Init из r41.js:50)
SAVE_MIG[1]=function(s){ s=migrate4(s); return s; };
// 2 → 3: migrate4 → rt41Init → r413MigLearnOne (для живого save; для чужого объекта — то же правило) → поля v3
SAVE_MIG[2]=function(s){ s=migrate4(s); rt41Init(s);
  if(s===save) r413MigLearnOne(); else if(!s.learnOne||typeof s.learnOne!=='object'||Array.isArray(s.learnOne)) s.learnOne={};
  if(typeof s.ts!=='number'||!Number.isFinite(s.ts)||s.ts<0) s.ts=0;          // мс последней записи (ставит store)
  if(typeof s.build!=='string') s.build='';                                     // версия, которая записала (ставит store)
  return s; };
function saveMigrate(s){
  if(!s||typeof s!=='object'||Array.isArray(s)) s={v:1};
  if(s.v!==1) s.v=1;
  let sv=(typeof s.sv==='number'&&Number.isFinite(s.sv)&&s.sv>=1)?Math.floor(s.sv):1;
  if(sv>SAVE_SV) return s; // сейв новее сборки: схему не трогаем
  for(;sv<SAVE_SV;sv++){ s=SAVE_MIG[sv](s); s.v=1; s.sv=sv+1; }
  return s; }
// Старые вызовы migrate4 (heroesFix, mergeCloud4, …) видят сейв v3 как v2: иначе «первый проход» save4.js:8
// пересчитал бы громкость из mute и вернул sv=2. После вызова sv=3 возвращается.
HOOK.wrap('migrate4','save.sv3',function(orig,s,...a){ const three=!!(s&&typeof s==='object'&&s.sv===SAVE_SV); if(three) s.sv=2;
  let r; try{ r=orig(s,...a); } finally{ if(three&&s&&typeof s==='object') s.sv=SAVE_SV; }
  if(three&&r&&typeof r==='object') r.sv=SAVE_SV; return r; });
// Каждая запись ставит ts и build
HOOK.wrap('store','save.stamp',function(orig,...a){ try{ save.ts=Date.now(); save.build=(typeof BUILD!=='undefined'&&BUILD.ver)||save.build||''; }catch(e){ HOOK.err.push({kind:'throw',msg:'save.stamp: '+String(e).slice(0,120)}); } return orig(...a); });
// Загрузка: save4.js:34 уже прогнал migrate4 без маски v3 (p_save грузится позже) — громкость из снимка до старых миграций (hooks.js)
(function(){ const pre=window.SAVE_PRE;
  if(pre&&pre.sv===SAVE_SV&&pre.vol&&typeof pre.vol==='object'){ const v={}; for(const k of ['music','voice','sfx']){ const x=+pre.vol[k]; v[k]=Number.isFinite(x)?Math.max(0,Math.min(100,Math.round(x))):(save.vol&&save.vol[k]); } save.vol=v; }
  const before=JSON.stringify(save); const m=saveMigrate(save); if(m!==save) Object.assign(save,m); /* тот же объект: модули держат ссылку */
  /* запись — после всех скриптов, чтобы save.build взял BUILD.ver из ver.js */
  if(JSON.stringify(save)!==before) document.addEventListener('DOMContentLoaded',()=>store(),{once:true}); })();
window.__save3={SAVE_SV,SAVE_MIG,saveMigrate};
