// ================= p_feel.js — домен «ощущение удара» =================
// Домен: feel — общий хелпер squash & stretch и hit-stop. Пункты ТЗ: A-16.
// Правило домена (A-04): только HOOK.* — без старых алиас-обёрток глобалов (обёртка tripUpdate — HOOK.wrap 'feel.stop').
//   FEEL.squash(obj,пресет) — ставит obj.sq = TUNE feel.sq.<пресет> (механика obj.sq прежняя: возврат к 1 со скоростью dt*12,
//     отрисовка w=64*(2-sq), h=64*sq). Амплитуда зажата в 0,6…1,5; спокойный режим (save.calm) — вдвое ближе к 1.
//   FEEL.hitstop(пресет) — TUNE feel.<пресет> кадров при 60 Гц (2…5, иначе отказ) → существующий hitstop(n/60) (G.stop).
//     Не чаще одного раза на 12 кадров игрового времени (G.t), спокойный режим — 0. Нокаут босса bossDie (hitstop(.25)) — сцена, не трогаем.
//   В поездке G.stop раньше не читался никем (game.js:64 — только бой): обёртка tripUpdate пропускает кадр мира, пока G.stop>0,
//     касания этого кадра не теряются — переносятся в следующий. z.sq (шкала «давки») хелпер не трогает.
//   Пресеты — TUNE_DEFAULT.feel (tune.js), крутятся в панели A-17. Было → стало (литерал → пресет):
//     actors.js:59 e.sq=.7 → hit_heavy · actors.js:61 hitstop(.08) → hit_heavy 5 · actors.js:62 hitstop(.045) → hit_light 3 · actors.js:66 hitstop(.08) → combo 5
//     bosses.js:11 e.sq=.85, hitstop(.04) → boss_hit (.85 / 2) · enemies.js:23, game.js:34 e.sq=1.4 → land · hero.js:8 h.sq=1.35 → jump (приземление после прыжка)
//     bosses.js:8 e.sq=1.3 → boss_land · hero.js:23 h.sq=.7 → takeoff · hero.js:68 h.sq=.75 → hurt · game.js:67 h.sq=.85 → hic · trip.js:172, exit.js:44 e.sq=.8 → shove · zone_platcar.js:31 e.sq=.7 → crowd
//     office4.js:238, zone_platcar.js:43 срабатывание шкалы «давки» (z.sq>=1) → hitstop crush 4 (новое)
'use strict';
P_MOD.feel={items:['A-16'],file:'p_feel.js'};
const FEEL=(function(){
  const F={GAP:12,MINF:2,MAXF:5,SQ_MIN:.6,SQ_MAX:1.5,lastT:-1e9,n:0,skipped:0,held:null,
    HS:['hit_light','hit_heavy','boss_hit','crush','combo'],SQ:['hit_light','hit_heavy','hurt','land','jump','boss_hit','takeoff','shove','crowd','hic','boss_land']};
  for(const k of F.HS) TUNE.reg('feel.'+k,TUNE_DEFAULT.feel[k],{min:F.MINF,max:F.MAXF,step:1});
  for(const k of F.SQ) TUNE.reg('feel.sq.'+k,TUNE_DEFAULT.feel.sq[k],{min:F.SQ_MIN,max:F.SQ_MAX,step:.05});
  const _feelCalm=()=>!!(typeof save!=='undefined'&&save&&save.calm);
  function bad(s){ try{ HOOK.err.push({kind:'feel',msg:'HOOK feel: '+s,t:Math.round(performance.now())}); }catch(e){ console.warn('feel: '+s); } }
  F.amp=function(p){ let a=TUNE.get('feel.sq.'+p); if(typeof a!=='number'||!isFinite(a)) return null; a=Math.max(F.SQ_MIN,Math.min(F.SQ_MAX,a)); return _feelCalm()?1+(a-1)/2:a; };
  F.squash=function(obj,p){ const a=F.amp(p); if(a===null){ bad('нет пресета squash «'+p+'»'); return false; } if(obj) obj.sq=a; return a; };
  /* проверка из шаблона (squashStretch.ts): отклонение ≤ 0,6 и площадь спрайта (2−sq)·sq не проседает больше чем на 16 % */
  F.vol=function(sq){ return (2-sq)*sq; };
  F.frames=function(p){ const n=TUNE.get('feel.'+p); return typeof n==='number'&&isFinite(n)?n:null; };
  F.hitstop=function(p){ const n=F.frames(p);
    if(n===null||n<F.MINF||n>F.MAXF){ bad('hit-stop «'+p+'» = '+n+' кадров вне '+F.MINF+'…'+F.MAXF+' — отказ'); return 0; }
    if(_feelCalm()) return 0;
    const t=G.t||0; if(t<F.lastT) F.lastT=-1e9;
    if(t-F.lastT<F.GAP/60-1e-9){ F.skipped++; return 0; }
    F.lastT=t; F.n++; hitstop(n/60); return n; };
  return F; })();
window.FEEL=FEEL;
HOOK.wrap('tripUpdate','feel.stop',function(orig,dt){
  if(G.scene==='trip'&&G.stop>1e-6&&!paused){ G.stop=G.stop-dt>1e-6?G.stop-dt:0; FEEL.held=(FEEL.held||[]).concat(input.events||[]); return; }
  if(FEEL.held){ if(input.events) input.events.unshift(...FEEL.held); FEEL.held=null; }
  return orig(dt); },{replace:true,why:'A-16 hit-stop в поездке: кадр мира пропускается, пока G.stop>0 (как game.js:64 в бою), касания переносятся'});
