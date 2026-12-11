// ================= hooks.js — реестр хуков (A-03, ТЗ v2.2) =================
// Подключается сразу после core.js. Ставит обёртку поверх ТЕКУЩЕГО глобала (window[name]): объявления function
// в классических скриптах лежат на window, старые цепочки «const _o=f; f=function…» продолжают работать.
//   HOOK.wrap(name,id,fn,opt) — fn(orig,...args); id пишется в HOOK.chain[name]; opt.replace=true требует opt.why
//   HOOK.on(evt,id,fn) / HOOK.emit(evt,...a) — синхронная шина; каждый обработчик в своём try; > 2 мс — предупреждение
//   HOOK.dump() — JSON цепочек {name:[id…]} в порядке установки (внутренний → внешний)
//   P_MOD — реестр доменных модулей (A-04)
// Ошибки не глотаем молча: всё в HOOK.err (последние 100), повтор id — ещё и в window.__errs.
'use strict';
const HOOK=(function(){
  const H={chain:{},subs:{},err:[],SLOW_MS:2,MAX_ERR:100};
  const seen={}; // ключ → уже сообщали (чтобы не спамить каждый кадр)
  function report(kind,msg,toErrs){ const s='HOOK '+kind+': '+msg; H.err.push({kind:kind,msg:s,t:Math.round(performance.now())}); if(H.err.length>H.MAX_ERR) H.err.splice(0,H.err.length-H.MAX_ERR);
    if(toErrs) (window.__errs=window.__errs||[]).push(s.slice(0,200)); return s; }
  function once(key,kind,msg){ if(seen[key]) return; seen[key]=1; report(kind,msg); }
  function estr(e){ return String(e&&e.stack||e).slice(0,160); }
  H.wrap=function(name,id,fn,opt){ opt=opt||{};
    const ch=H.chain[name]||[];
    if(ch.indexOf(id)>=0){ report('dup','повтор id «'+id+'» для '+name+' — вторая установка пропущена',true); return false; }
    const orig=window[name];
    if(typeof orig!=='function'){ report('nofn',name+' не функция (id «'+id+'») — обёртка не поставлена'); return false; }
    if(typeof fn!=='function'){ report('nofn','обёртка «'+id+'» для '+name+' не функция'); return false; }
    if(opt.replace&&!opt.why){ report('why','replace без opt.why для '+name+'/'+id+' — обёртка не поставлена'); return false; }
    const w=function(){ const self=this, args=arguments; let called=false;
      const o=function(){ called=true; return orig.apply(self,arguments); };
      let r;
      try{ r=fn.apply(self,[o].concat(Array.prototype.slice.call(args))); }
      catch(e){ report('throw',name+'/'+id+': '+estr(e)); if(!called) return orig.apply(self,args); return undefined; }
      if(!called&&!opt.replace) once('nocall:'+name+'/'+id,'nocall',name+'/'+id+' не позвал оригинал (нужен opt.replace и opt.why)');
      return r; };
    w.__hook={name:name,id:id,orig:orig};
    window[name]=w; ch.push(id); H.chain[name]=ch; return true; };
  H.on=function(evt,id,fn){ const L=H.subs[evt]||(H.subs[evt]=[]);
    if(L.some(function(s){ return s.id===id; })){ report('dup','повтор id «'+id+'» для события '+evt+' — вторая подписка пропущена',true); return false; }
    if(typeof fn!=='function'){ report('nofn','обработчик «'+id+'» события '+evt+' не функция'); return false; }
    L.push({id:id,fn:fn}); return true; };
  H.emit=function(evt){ const L=H.subs[evt]; if(!L||!L.length) return 0; const a=Array.prototype.slice.call(arguments,1);
    for(let i=0;i<L.length;i++){ const s=L[i], t0=performance.now();
      try{ s.fn.apply(null,a); }catch(e){ report('throw','on '+evt+'/'+s.id+': '+estr(e)); }
      const dt=performance.now()-t0; if(dt>H.SLOW_MS) report('slow','on '+evt+'/'+s.id+' '+dt.toFixed(1)+' мс > '+H.SLOW_MS+' мс'); }
    return L.length; };
  H.dump=function(){ return JSON.parse(JSON.stringify(H.chain)); };
  H.dumpOn=function(){ const o={}; for(const k in H.subs) o[k]=H.subs[k].map(function(s){ return s.id; }); return o; };
  return H;
})();
window.HOOK=HOOK;
// A-04: реестр доменных модулей src/p_*.js — каждый объявляет P_MOD.<домен>={items:[пункты ТЗ]}
const P_MOD={}; window.P_MOD=P_MOD;
// A-06: снимок полей сейва до старых миграций (save4.js:34 прогоняет migrate4 ещё до p_save.js) — для p_save
const SAVE_PRE=(function(){ try{ return {sv:save.sv,vol:save.vol&&typeof save.vol==='object'?JSON.parse(JSON.stringify(save.vol)):null}; }catch(e){ return null; } })();
window.SAVE_PRE=SAVE_PRE;
