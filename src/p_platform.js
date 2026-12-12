// ================= p_platform.js — домен «платформа» =================
// Домен: platform — слой PLATFORM (web / telegram / yandex). Пункты ТЗ: B-01, A-18 (B-02…B-08 добавят сюда «назад», сейв, Домой).
// Правило домена (A-04): только HOOK.* — без старых алиас-обёрток глобалов; игровой код зовёт PLATFORM, а не window.Telegram / YaGames.
// B-01: telegram-web-app.js из index.html убран, core.js не тронут: tg===null, его TG-ветки инертны (core.js:5). A-18: Telegram и Яндекс — адаптеры,
// грузятся динамически и ТОЛЬКО по признаку запуска (хэш tgWebApp*, ?platform=tg|yandex, домен Яндекса). По умолчанию 'web': 0 запросов вовне.
// Контракт (сверен с mobile-game-template/src/platform.ts, расхождения — в PROGRESS.md «A2-а: сверка с шаблоном»):
//   PLATFORM.id 'web'|'telegram'|'yandex' · init()→Promise · ready() · gameplay('start'|'stop') · PLATFORM.save: get(key)/set(key,val) (localStorage, davka_v1)
//   haptic(kind)→bool (true = адаптер сделал сам) · onBack(cb) · backVisible(bool) · lang() · ads.show()/pay.buy() → {ok:false,reason:'off'} (заглушки).
// Сбой адаптера (SDK не загрузился, init отклонён, таймаут) → тихий возврат на web + строка в HOOK.err (видна в панели A-10).
'use strict';
P_MOD.platform={items:['B-01','A-18'],file:'p_platform.js'};
const PLATFORM=(function(){
  const SAVE_KEY_='davka_v1', TG_URL='https://telegram.org/js/telegram-web-app.js', YA_URL='/sdk.js', TIMEOUT=5000;
  const OFF=function(){ return Promise.resolve({ok:false,reason:'off'}); };
  function perr(msg,e){ const s='PLATFORM '+msg+(e?': '+String(e&&e.message||e).slice(0,120):''); HOOK.err.push({kind:'platform',msg:s,t:Math.round(performance.now())}); if(HOOK.err.length>HOOK.MAX_ERR) HOOK.err.splice(0,HOOK.err.length-HOOK.MAX_ERR); }
  function loadScript(src,ms){ return new Promise(function(res){ const s=document.createElement('script'); const t=setTimeout(function(){ res(false); },ms||TIMEOUT);
    s.src=src; s.async=true; s.onload=function(){ clearTimeout(t); res(true); }; s.onerror=function(){ clearTimeout(t); res(false); }; document.head.appendChild(s); }); }
  function timeout(ms,what){ return new Promise(function(_,rej){ setTimeout(function(){ rej(new Error(what+': таймаут '+ms+' мс')); },ms); }); }
  // ---- что просят: ?platform=… сильнее признаков запуска; без признаков — web ----
  function want(){ let q=''; try{ q=(new URLSearchParams(location.search).get('platform')||'').toLowerCase(); }catch(e){ q=''; }
    if(q==='web') return 'web'; if(q==='tg'||q==='telegram') return 'telegram'; if(q==='ya'||q==='yandex') return 'yandex';
    if(/[#&?]tgWebApp(Data|Platform|Version)=/.test(location.hash||'')) return 'telegram';
    try{ if(sessionStorage.getItem('__telegram__initParams')) return 'telegram'; }catch(e){ perr('sessionStorage недоступен',e); }
    if(/(^|\.)yandex\.(ru|com|net|by|kz|uz)$|(^|\.)playhop\.com$/.test(location.hostname||'')) return 'yandex';
    return 'web'; }
  // ---- адаптеры: web — база (текущее поведение игры, ничего не делает) ----
  const web={id:'web',
    ready:function(){}, gameplay:function(){}, backVisible:function(){}, onBack:function(){},
    haptic:function(){ return false; },   // false → старый haptic() ядра (navigator.vibrate) отрабатывает как раньше
    lang:function(){ return String(navigator.language||'ru').slice(0,2).toLowerCase(); }};
  function tgAdapter(w){ const v=function(x){ try{ return !!(w.isVersionAtLeast&&w.isVersionAtLeast(x)); }catch(e){ return false; } };
    const a=Object.assign({},web,{id:'telegram',w:w,cb:null});
    // если Telegram.WebApp был уже на странице при загрузке ядра, core.js (tg===w) сам сделал tgInit, повесил BackButton и, в Telegram (inTG), делает tgBack/haptic — тогда адаптер не дублирует
    const coreInit=(typeof tg!=='undefined'&&tg===w), coreRun=coreInit&&typeof inTG!=='undefined'&&!!inTG;
    // то же, что делал core.tgInit() (core.js:11–18) — ядро его не вызывает, оно загружено без Telegram
    if(!coreInit){
    try{ w.expand(); }catch(e){ perr('tg expand',e); }
    try{ if(v('8.0')&&w.requestFullscreen&&!w.isFullscreen) w.requestFullscreen(); }catch(e){ perr('tg fullscreen',e); }
    try{ if(v('8.0')&&w.lockOrientation) w.lockOrientation(); }catch(e){ perr('tg lockOrientation',e); }
    try{ if(v('7.7')&&w.disableVerticalSwipes) w.disableVerticalSwipes(); }catch(e){ perr('tg swipes',e); }
    try{ if(v('6.1')){ w.setHeaderColor('#1b1426'); w.setBackgroundColor('#1b1426'); } }catch(e){ perr('tg colors',e); }
    try{ if(w.onEvent) for(const ev of ['viewportChanged','fullscreenChanged','safeAreaChanged','contentSafeAreaChanged']) w.onEvent(ev,function(){ window.dispatchEvent(new Event('resize')); }); }catch(e){ perr('tg onEvent',e); }
    a.ready=function(){ try{ w.ready(); }catch(e){ perr('tg ready',e); } };
    a.onBack=function(cb){ try{ if(!w.BackButton||!v('6.1')) return; if(a.cb) w.BackButton.offClick(a.cb); a.cb=cb; if(cb) w.BackButton.onClick(cb); }catch(e){ perr('tg onBack',e); } };
    }
    if(!coreRun){
    a.backVisible=function(show){ try{ if(w.BackButton&&v('6.1')) show?w.BackButton.show():w.BackButton.hide(); }catch(e){ perr('tg BackButton',e); } };
    a.haptic=function(k){ try{ const H=w.HapticFeedback; if(!H||!v('6.1')) return false;
      if(k==='light'||k==='medium'||k==='heavy'||k==='rigid'||k==='soft') H.impactOccurred(k); else if(k==='select') H.selectionChanged(); else H.notificationOccurred(k); return true; }catch(e){ perr('tg haptic',e); return false; } };
    }
    a.lang=function(){ try{ const l=w.initDataUnsafe&&w.initDataUnsafe.user&&w.initDataUnsafe.user.language_code; if(l) return String(l).slice(0,2).toLowerCase(); }catch(e){ perr('tg lang',e); } return web.lang(); };
    return a; }
  function yaAdapter(sdk){ const a=Object.assign({},web,{id:'yandex',sdk:sdk}); const F=sdk&&sdk.features||{};
    a.ready=function(){ try{ if(F.LoadingAPI) F.LoadingAPI.ready(); }catch(e){ perr('ya LoadingAPI.ready',e); } };
    a.gameplay=function(k){ try{ if(F.GameplayAPI) k==='start'?F.GameplayAPI.start():F.GameplayAPI.stop(); }catch(e){ perr('ya GameplayAPI.'+k,e); } };
    a.lang=function(){ try{ const l=sdk.environment&&sdk.environment.i18n&&sdk.environment.i18n.lang; if(l) return String(l).slice(0,2).toLowerCase(); }catch(e){ perr('ya lang',e); } return web.lang(); };
    return a; }
  function tgLoad(){ return (window.Telegram&&window.Telegram.WebApp?Promise.resolve(true):loadScript(TG_URL)).then(function(ok){ const w=window.Telegram&&window.Telegram.WebApp; if(!ok&&!w) throw new Error('telegram-web-app.js не загрузился'); if(!w) throw new Error('нет Telegram.WebApp'); return tgAdapter(w); }); }
  function yaLoad(){ return (window.YaGames?Promise.resolve(true):loadScript(YA_URL)).then(function(ok){ if(!window.YaGames) throw new Error(ok?'нет YaGames после '+YA_URL:YA_URL+' не загрузился');
    return Promise.race([window.YaGames.init(),timeout(TIMEOUT,'YaGames.init')]); }).then(function(sdk){ if(!sdk) throw new Error('YaGames.init() без sdk'); return yaAdapter(sdk); }); }
  // ---- фасад ----
  let cur=web, initP=null, frame1=false, initDone=false, readySent=false;
  const P={id:'web',gp:false,backShown:false,backCb:null,
    ads:{show:OFF}, pay:{buy:OFF},
    save:{ get:function(key){ try{ return localStorage.getItem(key||SAVE_KEY_); }catch(e){ return null; } },
          set:function(key,val){ try{ localStorage.setItem(key||SAVE_KEY_,val); return true; }catch(e){ return false; } } },
    init:function(){ if(initP) return initP; const w=want();
      initP=(w==='web'?Promise.resolve(web):w==='telegram'?tgLoad():yaLoad()).catch(function(e){ perr('адаптер «'+w+'» не включился, работаем как web',e); return web; })
        .then(function(ad){ cur=ad; P.id=ad.id; if(window.BUILD) BUILD.platform=P.id;
          if(P.backCb) ad.onBack(P.backCb); if(P.backShown) ad.backVisible(true); if(P.gp) ad.gameplay('start');
          initDone=true; tryReady(); return ad.id; });
      return initP; },
    ready:function(){ frame1=true; tryReady(); },   // «игра готова к вводу»: адаптеру уходит один раз, когда есть и кадр, и адаптер
    gameplay:function(k){ const on=k==='start'; if(on===P.gp) return; P.gp=on; cur.gameplay(on?'start':'stop'); },   // пары start/stop, повторы гасим
    haptic:function(k){ return cur.haptic(k); },
    onBack:function(cb){ P.backCb=cb||null; cur.onBack(P.backCb); },
    backVisible:function(show){ P.backShown=!!show; cur.backVisible(P.backShown); },
    lang:function(){ return cur.lang(); }};
  function tryReady(){ if(readySent||!frame1||!initDone) return; readySent=true; cur.ready(); }
  return P; })();
window.PLATFORM=PLATFORM;
PLATFORM.onBack(function(){ if(typeof window.onBack==='function') window.onBack(); });   // системная «назад» (Telegram BackButton) → общий window.onBack (B-02 повесит на него слои)
PLATFORM.init();
// первый интерактивный кадр: boot.js ставит rAF(loop) позже этого файла, наш второй rAF приходит после первого кадра игры
requestAnimationFrame(function(){ requestAnimationFrame(function(){ PLATFORM.ready(); }); });
// ядро зовёт tgBack(show) и haptic(k) по игре (core.js:19, 142): ядро без Telegram их не исполняет, мы переправляем в адаптер
HOOK.wrap('tgBack','platform.back',function(orig,show){ const r=orig(show); PLATFORM.backVisible(!!show); return r; });
HOOK.wrap('haptic','platform.haptic',function(orig,k){ if(save.noHaptic) return; if(PLATFORM.haptic(k)) return; return orig(k); },
  {replace:true,why:'адаптер Telegram даёт нативные хаптики; без адаптера зовём старый haptic() (navigator.vibrate) как раньше'});
// gameplay для Яндекса: идёт, пока поездка активна (не пауза, не конец); пауза/результат/карта/титул/вкладка скрыта — стоп
const _platActive=()=>G.scene==='trip'&&!!TR.z&&!TR.done&&!paused;
HOOK.on('trip:frame','platform.gameplay',function(){ PLATFORM.gameplay(_platActive()?'start':'stop'); });
HOOK.on('trip:finish','platform.gameplay',function(){ PLATFORM.gameplay('stop'); });
HOOK.on('scene','platform.gameplay',function(e){ if(window.BUILD&&BUILD.platform!==PLATFORM.id) BUILD.platform=PLATFORM.id; if(e.scene!=='trip') PLATFORM.gameplay('stop'); });
document.addEventListener('visibilitychange',function(){ if(document.hidden) PLATFORM.gameplay('stop'); });
