// ================= p_events.js — домен «события» =================
// Домен: events — шина событий поверх старых цепочек. Пункты ТЗ: A-03.
// Правило домена (A-04): только HOOK.* — без старых алиас-обёрток глобалов, новые модули подписываются на события.
// Первый доменный модуль, подключается после r415.js. Один раз оборачивает 8 глобалов через HOOK.wrap
// поверх ТЕКУЩИХ цепочек (старые обёртки не переписываем) и испускает события:
//   trip:frame {dt,skipped} · trip:finish {win,reason} · day:start {idx,resume} · zone:enter {zi,k} · scene {scene,from,via} · store {}
// trip:frame приходит ПОСЛЕ всей старой цепочки tripUpdate. skipped=true — старый слой рано вернулся и не позвал
// низ цепочки (trip.js:125): G.time не сдвинулся, хотя поездка не на паузе, не закончена и dt>0
// (пример: открытая карточка TR.tut, ui31.js:62). Аргументы и результат каждой функции передаются без изменений.
'use strict';
P_MOD.events={items:['A-03'],file:'p_events.js'};
HOOK.wrap('tripUpdate','events.frame',function(orig,...a){
  const dt=a[0], pre=!paused&&!!TR.z&&!TR.done&&dt>0, t0=G.time; const r=orig(...a);
  HOOK.emit('trip:frame',{dt:dt,skipped:pre&&!TR.done&&G.time===t0}); return r; });
HOOK.wrap('tripFinish','events.finish',function(orig,...a){ const was=!!TR.done; const r=orig(...a);
  if(!was&&TR.done) HOOK.emit('trip:finish',{win:!!TR.win,reason:TR.reason||''}); return r; });
HOOK.wrap('startDay','events.day',function(orig,...a){ const r=orig(...a); HOOK.emit('day:start',{idx:a[0],resume:!!(a[1]&&a[1].resume)}); return r; });
HOOK.wrap('nextZone','events.zone',function(orig,...a){ const zi=TR.zi; const r=orig(...a);
  if(TR.zi!==zi&&TR.z&&TR.zones&&TR.zones[TR.zi]===TR.z) HOOK.emit('zone:enter',{zi:TR.zi,k:TR.z.k}); return r; });
for(const f of ['showResult','toMap','toTitle']) HOOK.wrap(f,'events.scene',function(orig,...a){ const from=G.scene; const r=orig(...a); HOOK.emit('scene',{scene:G.scene,from:from,via:f}); return r; });
HOOK.wrap('store','events.store',function(orig,...a){ const r=orig(...a); HOOK.emit('store',{}); return r; });
