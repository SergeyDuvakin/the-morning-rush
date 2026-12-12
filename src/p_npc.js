// ================= p_npc.js — домен «люди, зонты и вещи» (A-14, ТЗ v2.4) =================
// Домен: npc — NPC: распутывание (npcUnstick411), расталкивание (r412Destack), разлипание (r414UnmergeNpcs), пол перехода (r414PassFloor, мягкая версия 4.1.5); зонты (umbRect, drawUmb, umbGive), косметика и поза лёжа (drawActor), вещи в руках (ACC.hugebag, ACC.box, mkNpc).
// Пункты ТЗ: A-14 (перенос живого кода из r411.js, r412.js, r414.js, r415.js без изменения тел функций и порядка цепочек).
// Правило домена (A-04): только HOOK.* для глобальных функций — бывшие алиас-обёртки (константа-алиас + присваивание глобалу) стали
// HOOK.wrap(имя, '<домен>.<rфайл>_<строка>', function(<прежний алиас>, …){ прежнее тело }). Обёртки свойств объектов
// (ZONES.*, SEV.*, ACC.*, CUTS.*) остаются присваиванием свойства, как было. Где тело читало arguments — rest-параметр __a.
// Порядок блоков = порядок в старых файлах; домены A-14 подключаются сразу после tune.js и ДО p_events.js, поэтому
// цепочки (в т.ч. tripUpdate, startDay, tripFinish) те же по порядку: старые обёртки внутри, events/feel снаружи.
// Метка «← rXXX.js:N» — старое место (номера строк в карточках B…K ищите по имени функции, новое место — docs/ARCH_MAP.md).
// Мёртвый код (I-02…I-04) перенесён как есть: чистка — отдельными пунктами по «ок» Сергея.
'use strict';
P_MOD.npc={items:['A-14'],file:'p_npc.js',from:['r411.js','r412.js','r414.js','r415.js']};
// @a14-legacy-begin — перенесённые тела без изменений: правила P_RULE (пустой catch, input.events.length=0) здесь не проверяются до I-02…I-04
// ← r411.js:17
// ---------- 4) NPC не шагают на месте: впереди препятствие → обход по вертикали в пределах тротуара/зала; не вышло 3 раза → разворот или ждать (idle) ----------
function npcSolidAhead411(z,e,dir){ const S=z.solids||[]; for(const s of S){ if(e.y>s[1]-7&&e.y<s[3]+7){ if(dir>0&&s[0]-e.x>-4&&s[0]-e.x<16) return s; if(dir<0&&e.x-s[2]>-4&&e.x-s[2]<16) return s; } } return null; }
// ← r411.js:18
function npcUnstick411(z,dt){ const L=[...(z.npcs||[]),...(z.extra||[])], nY=z.y0===undefined, y0=nY?-1e4:z.y0, y1=nY?1e4:z.y1;
  for(const e of L){ if(e===G.hero||e.hide||e.sit||e.pin&&!e.free) continue; const p=e.p411||(e.p411={ax:e.x,ay:e.y,t:0,stk:0}); if(p.z!==z){ p.z=z; p.ax=e.x; p.ay=e.y; p.t=0; p.stk=0; e.side411=0; }
    const mover=!nY&&(e.free||e.street||e.wander); 
    // предвидение: свободный пешеход упирается в препятствие — заранее шаг вбок
    if(mover&&e.st==='walk'&&!(e.side411>0)&&e.dir){ const s=npcSolidAhead411(z,e,e.dir); if(s){ const up=s[1]-8, dn=s[3]+8, cu=up>=y0, cd=dn<=y1; if(cu||cd){ e.sdir411=(cu&&(!cd||e.y-up<dn-e.y))?-1:1; e.side411=.7; } else { e.dir*=-1; e.face=e.dir; } } }
    if(e.side411>0){ if(p.sx===undefined) p.sx=e.x; e.side411-=dt; e.y=clamp(e.y+e.sdir411*48*dt,y0,y1);
      // упёрся в край тротуара или вбок не помогает (x не сдвинулся) — стоп, пауза и разворот, без «качания» на месте
      if(e.y<=y0+.01||e.y>=y1-.01||(e.side411<.25&&Math.abs(e.x-p.sx)<2)){ e.side411=0; e.wait411=.8; p.tries=0; if(e.dir){ e.dir*=-1; e.face=e.dir; } }
      if(!(e.side411>0)) p.sx=undefined; }
    // чистое смещение от «якоря»: дрожание туда-обратно тоже считается топтанием на месте
    p.T=(p.T||0)+dt; const H=p.h||(p.h=[]); if(e.st!=='walk'){ H.length=0; p.stk=0; } else { H.push([p.T,e.x,e.y]); while(H.length&&p.T-H[0][0]>.95) H.shift();
      // смещение за последние ~0,45 и ~0,9 с: топтание и дрожание «туда-обратно» тоже ловим
      const near=(age)=>{ let q=null; for(const r of H){ if(p.T-r[0]<=age){ q=r; break; } } return q&&p.T-q[0]>=age-.06?Math.hypot(e.x-q[1],e.y-q[2]):99; };
      const s45=near(.45), s90=near(.9); p.stk=(s45<3||s90<3)?Math.max(p.stk,.45)+(s90<3?.5:0):0; }
    if(e.side411>0&&e.side411<.35&&p.stk>=.45){ e.side411=0; e.wait411=.8; p.stk=0; H.length=0; p.tries=0; if(e.street&&e.dir){ e.dir*=-1; e.face=e.dir; } }
    else if(!(e.side411>0)&&p.stk>=.45){ p.stk=0; H.length=0; p.tries=(p.tries||0)+1; R411.unstuck=(R411.unstuck|0)+1;
      if(e.street&&p.tries<3){ e.sdir411=e.y-y0<y1-e.y?1:-1; if(p.tries===2) e.sdir411*=-1; e.side411=.6; }
      else { e.wait411=.8; p.tries=0; if(mover&&e.dir){ e.dir*=-1; e.face=e.dir; } } }
    if(e.wait411>0){ e.wait411-=dt; if(e.st==='walk') e.set('idle'); } }
}
// ← r411.js:41
// ---------- 4.1.1 #6: зонт — в руке НАД головой, стержень сбоку от лица (не через лицо), кулак у ручки; у персонажей атласа (ch) зонтов нет ----------
// габарит головы по реальному спрайту (верхние 9 строк непрозрачных пикселей), кешируется на спрайте
function umbHeadBox411(e){ try{ if(!e.spec||typeof personSprite!=='function') return null; const img=personSprite(e.spec,'idle',0,'norm',0); if(!img) return null; if(img.__hb411!==undefined) return img.__hb411;
  const c=img.getContext?img:null; let res=null; if(c){ const d=c.getContext('2d').getImageData(0,0,img.width,img.height).data, Wd=img.width; let top=-1; for(let y=0;y<img.height&&top<0;y++) for(let x=0;x<Wd;x++) if(d[(y*Wd+x)*4+3]>200){ top=y; break; }
    if(top>=0){ let mn=99,mx=-1; for(let y=top;y<Math.min(img.height,top+9);y++) for(let x=0;x<Wd;x++) if(d[(y*Wd+x)*4+3]>200){ mn=Math.min(mn,x); mx=Math.max(mx,x); } res={top:top*64/img.height,minx:mn*64/Wd,maxx:(mx+1)*64/Wd}; } }
  img.__hb411=res; return res; }catch(_){ return null; } }
// ← r411.js:45
HOOK.wrap('umbRect','npc.r411_45',function(_ur,e,sx,sy){ const u=e.umb4; if(!u||u.st==='closed') return _ur(e,sx,sy);
    const dk=dS(depthK(e.rx!==undefined?e.ry:e.y)), fn=umbFrame(u), r=ATL4.umb.f[fn]; if(!r) return null; const f=e.face<0?-1:1;
    const hr=((e.spec&&e.spec.headR)||7), hb=fn.startsWith('wet_')?24:(r[3]===26?24:23), shaftX=fn.startsWith('openA_')?(r[2]===9?4:7):13;
    const m=umbHeadBox411(e), headTop=m?sy-64*dk+4+m.top*dk:sy-umbHeadH(e)*dk, fwd=Math.min((hr+4)*dk,m?(m.maxx-32)*dk:(hr+1)*dk);
    const hy=Math.round(Math.min(headTop+hr*dk*1.3,headTop+hb-11-3)), /* низ купола (строка 11) всегда ≥3 px над макушкой */ hx=Math.round(sx+f*(fwd+3)); // кулак: на уровне виска, на 3 px впереди самой выступающей точки головы (козырёк, чёлка)
    const y=hy-hb, x=hx-(f<0?r[2]-1-shaftX:shaftX);
    return {fn,x,y,w:r[2],h:r[3],flip:f<0,canopyBottom:y+11,headTop:Math.round(headTop),hx,hy}; },{replace:true,why:'A-14: ранний выход без оригинала, как в r411.js:45'});
  HOOK.wrap('drawUmb','npc.r411_52',function(_du,e,sx,sy){ if(e.atl&&atlOk('ch')&&G.scene==='trip') return;
    if(e.umb4&&e.umb4.st==='closed'&&atlOk('umb')){ // закрытый зонт — висит в опущенной руке сбоку, от кисти до земли (раньше 24 px «палка» доставала до лица)
      const dk=dS(depthK(e.rx!==undefined?e.ry:e.y)), fn=umbFrame(e.umb4), r=ATL4.umb.f[fn]; if(!r) return; const f=e.face<0?-1:1, sp=e.spec||{}, sc=Math.max(.5,Math.min(1,18*dk/r[3])), w=Math.round(r[2]*sc), hh=Math.round(r[3]*sc);
      const x=Math.round(sx+f*Math.round(((sp.bodyW||12)/2+4)*dk)-w/2), y=Math.round(sy+1-hh); atlDraw(ctx,'umb',fn,x,y,f<0,sc); e.umbR={fn,x,y,w,h:hh,flip:f<0};
      if(e.umb4.wet&&Math.floor(G.t*3+e.anT*7)%4===0){ ctx.fillStyle='#8fc8ff'; ctx.fillRect(x+(f<0?w-2:1),y+hh+Math.floor(G.t*12)%3,1,1); } return; }
    _du(e,sx,sy); const q=e.umbR; if(q&&q.hx!==undefined&&e.umb4&&e.umb4.st!=='closed'){ const sp=e.spec||{}, dk=dS(depthK(e.rx!==undefined?e.ry:e.y)), f=e.face<0?-1:1, hr=sp.headR||7;
      // рука: от плеча к кулаку у ручки (рукав цвета куртки, контур), затем кулак
      const shx=Math.round(sx+f*Math.round(((sp.bodyW||12)/2-1)*dk)), shy=Math.round(q.headTop+(2*hr+2)*dk), n=Math.max(1,Math.round(Math.hypot(q.hx-shx,q.hy-shy)));
      // рука проходит ЗА головой: пиксели внутри габарита головы не рисуем (лицо всегда открыто)
      const m=umbHeadBox411(e), a0=m?(m.minx-32)*dk:-hr*dk, a1=m?(m.maxx-32)*dk:hr*dk, X0=Math.round(f>0?sx+a0:sx-a1), X1=Math.round(f>0?sx+a1:sx-a0), Y0=q.headTop, Y1=Math.round(q.headTop+(2*hr+1)*dk);
      const inHead=(x,y)=>x>=X0-1&&x<=X1+1&&y>=Y0-1&&y<=Y1;
      ctx.fillStyle=P.ink; for(let i=0;i<=n;i++){ const x=Math.round(shx+(q.hx-shx)*i/n), y=Math.round(shy+(q.hy-shy)*i/n); if(!inHead(x,y)) ctx.fillRect(x-1,y-1,3,3); }
      ctx.fillStyle=sp.top||'#4a5a7a'; for(let i=0;i<=n;i++){ const x=Math.round(shx+(q.hx-shx)*i/n), y=Math.round(shy+(q.hy-shy)*i/n); if(!inHead(x,y)) ctx.fillRect(x,y,1,1); }
      ctx.fillStyle=P.ink; ctx.fillRect(q.hx-2,q.hy-1,4,4); ctx.fillStyle=sp.skin||'#e8b48a'; ctx.fillRect(q.hx-1,q.hy,2,2); } },{replace:true,why:'A-14: ранний выход без оригинала, как в r411.js:52'});
  HOOK.wrap('umbGive','npc.r411_66',function(_ug,e,st){ if(e.atl) return; return _ug(e,st); },{replace:true,why:'A-14: ранний выход без оригинала, как в r411.js:66'});
// ← r411.js:70
// ---------- 4.1.1 #6/#8: косметика героя (панама, колпак, очки, шарф, значки, сумка/термос/морковка, уши) рисовалась в масштабе 1:1 от a.x —
// на улице герой уменьшен глубиной (dk≈0.82) и стоит в a.rx, поэтому шляпа/очки «висели» над головой. Теперь — тот же масштаб и точка, что у спрайта;
// в позе лёжа (падение на льду, нокаут) косметика не рисуется, чтобы не висеть в воздухе.
HOOK.wrap('drawActor','npc.r411_70',function(_da,a,ex){ const cs=save.cosmetics; if(a!==G.hero||!cs||!cs.on||!(G.scene==='trip'||G.scene==='cut')) return _da(a,ex);
    const pr=G.scene==='trip'&&a.rx!==undefined, ax=pr?a.rx:a.x, ay=pr?a.ry:a.y, dk=dS(depthK(ay)), cam=G.scene==='trip'?G.cam:0;
    const lying=a.st==='down'||a.st==='ko'||a.st==='rail'||a.st==='sleep'||a.sit; const on0=cs.on; let tf=0;
    if(lying) cs.on={};
    try{ return _da(a,(sx,sy)=>{ ex&&ex(sx,sy); if(!tf&&!lying){ tf=1; const xi=Math.round(a.x-cam), yi=Math.round(a.y-(a.z||0)), xr=Math.round(ax-cam), yr=Math.round(ay-(a.z||0)); const k=dk*(a.scale||1)/dS(1), sq=a.sq||1, kx=k*(2-sq), ky=k*sq; /* смещения косметики подобраны под передний план (dk=dS(1)) */
      // масштабируем координаты вручную и округляем — пиксели остаются чёткими (без сглаживания дробных fillRect)
      const fr=ctx.fillRect; tf=fr; ctx.fillRect=function(x,y,w,h){ const X0=Math.round(xr+(x-xi)*kx), Y0=Math.round(yr+(y-yi)*ky), X1=Math.round(xr+(x+w-xi)*kx), Y1=Math.round(yr+(y+h-yi)*ky); return fr.call(this,X0,Y0,Math.max(1,X1-X0),Math.max(1,Y1-Y0)); }; } }); }
    finally{ if(tf) delete ctx.fillRect; if(tf&&ctx.fillRect!==tf) ctx.fillRect=tf; cs.on=on0; } });
// ← r411.js:79
// ---------- 4.1.1 #7: поза «лежит» (падение на льду и т.п.) — спрайт касается земли (раньше висел на ~8 px над своей тенью) ----------
function downOff411(a){ try{ const img=personSprite(a.spec,'down',0,'hurt',0); if(!img) return 0; if(img.__do411!==undefined) return img.__do411; const d=img.getContext('2d').getImageData(0,0,img.width,img.height).data, Wd=img.width; let bot=-1;
    for(let y=img.height-1;y>=0&&bot<0;y--) for(let x=0;x<Wd;x++) if(d[(y*Wd+x)*4+3]>200){ bot=y; break; }
    const st=personSprite(a.spec,'idle',0,'norm',0), d2=st.getContext('2d').getImageData(0,0,st.width,st.height).data; let b2=-1; for(let y=st.height-1;y>=0&&b2<0;y--) for(let x=0;x<st.width;x++) if(d2[(y*st.width+x)*4+3]>200){ b2=y; break; }
    img.__do411=bot>=0&&b2>=0?Math.max(0,(b2-bot)*64/img.height):0; return img.__do411; }catch(_){ return 0; } }
// ← r411.js:83
HOOK.wrap('drawActor','npc.r411_83',function(_da,a,ex){ if(G.scene==='trip'&&a&&a.spec&&a.st==='down'&&!a.poseOv&&!(a.z>0)&&!a.atl){ const pr=a.rx!==undefined, dk=dS(depthK(pr?a.ry:a.y)), off=Math.round(downOff411(a)*dk*(a.scale||1)); if(off>0){ const z0=a.z||0; a.z=z0-off; try{ return _da(a,ex); } finally{ a.z=z0; } } } return _da(a,ex); });
// ← r412.js:162

// ---------- 6) обход глюков NPC (детекторы test/npcstuck.js) ----------
// а) МЦД/МЦК: правило «стоящие не под стиком/кнопками» телепортировало NPC на 50–110 px за кадр (и обратно при движении камеры) → плавный сдвиг ≤140 px/с.
// б) любые зоны: двое стоящих NPC в одной точке (первый кадр зоны «выталкивает» всех из-под кнопок к одному краю) → мягко разводим.
// в) турникеты: новые в очередь появлялись у видимого края зала (x=8) → входят из-за края экрана.
// г) кофейня: ушедший с кофе исчезал посреди экрана, новый появлялся в хвосте → уходит/приходит из-за края экрана.
// д) светофор: новые ждущие появлялись у зебры → подходят слева из-за края экрана.
const R412W=new WeakMap();
// ← r412.js:162
function r412Own(e,k,mk){ let o=e[k]; if(!o||R412W.get(o)!==e){ o=e[k]=mk(); R412W.set(o,e); } return o; }
// ← r412.js:163
// состояние не делится между клонами NPC
function r412Off(z){ return G.cam-26; }
// ← r412.js:164
function r412Destack(z,dt){ const A=(z.npcs||[]).filter(e=>!e.hide&&!e.ghost&&!e.sit&&!e.seat&&!(e.pin&&!e.ctl)&&!(e.ctl&&!e.pin)&&!e.slip412&&!e.inQ&&!e.q);
  for(let i=0;i<A.length;i++) for(let j=i+1;j<A.length;j++){ const a=A[i], b=A[j]; if(Math.abs(a.x-b.x)<5&&Math.abs(a.y-b.y)<3){ const m=a.dk412||(a.dk412=new Map()), t=(m.get(b)||0)+dt; m.set(b,t); if(t<.35) continue; const s=a.x<b.x?-1:a.x>b.x?1:(i%2?1:-1), v=(z.k==='car'?24:40)*dt; if(a.leaving!==undefined||b.leaving!==undefined){ const m=(a.leaving!==undefined&&b.leaving!==undefined)?b:(a.leaving!==undefined?b:a), sm=m===b?-s:s; m.x+=sm*v*1.4; if(m.hx!==undefined) m.hx+=sm*v*1.4; continue; } a.x+=s*v; b.x-=s*v; if(a.hx!==undefined) a.hx+=s*v; if(b.hx!==undefined) b.hx-=s*v;
      if(z.y0!==undefined){ const sy=a.y<=b.y?-1:1; a.y=clamp(a.y+sy*v*.5,z.y0,z.y1); b.y=clamp(b.y-sy*v*.5,z.y0,z.y1); } } } }
// ← r414.js:77

// ---------- 2) открытый зонт: видимая кисть на рукояти, рука с внешней стороны головы ----------
HOOK.wrap('drawUmb','npc.r414_78',function(_du,e,sx,sy){
    _du(e,sx,sy);
    const q=e.umbR; if(!q||q.hx===undefined||!e.umb4) return;
    if(e.atl&&atlOk('ch')&&G.scene==='trip') return;
    const sp=e.spec||{}, dk=dS(depthK(e.rx!==undefined?e.ry:e.y)), f=e.face<0?-1:1, hr=sp.headR||7;
    const open=e.umb4.st==='open';
    // рукоять: у open — q.hx/hy; у closed — чуть сбоку у бедра
    let hx=q.hx, hy=q.hy;
    if(!open){ hx=Math.round(sx+f*((sp.bodyW||12)/2+3)*dk); hy=Math.round(sy-6*dk); }
    const shx=Math.round(sx+f*Math.round(((sp.bodyW||12)/2-1)*dk));
    const shy=Math.round((q.headTop!=null?q.headTop:sy-28*dk)+(2*hr+2)*dk);
    const elx=Math.round(sx+f*((hr+(open?7:4))*dk));
    const ely=Math.round(shy+(hy-shy)*0.45);
    const stroke=(x0,y0,x1,y1,col,w)=>{
      const n=Math.max(1,Math.round(Math.hypot(x1-x0,y1-y0)));
      ctx.fillStyle=col;
      for(let i=0;i<=n;i++){ const x=Math.round(x0+(x1-x0)*i/n), y=Math.round(y0+(y1-y0)*i/n); ctx.fillRect(x-Math.floor(w/2),y-Math.floor(w/2),w,w); }
    };
    stroke(shx,shy,elx,ely,P.ink,3); stroke(elx,ely,hx,hy,P.ink,3);
    stroke(shx,shy,elx,ely,sp.top||'#4a5a7a',2); stroke(elx,ely,hx,hy,sp.top||'#4a5a7a',2);
    // кулак ЦЕНТРОМ на стержне + короткий стержень поверх кулака = «держит»
    ctx.fillStyle=P.ink; ctx.fillRect(hx-4,hy-3,8,7);
    ctx.fillStyle=sp.skin||'#e8b48a'; ctx.fillRect(hx-3,hy-2,6,5);
    ctx.fillStyle=P.ink; ctx.fillRect(hx-1,hy-6,3,12); // стержень сквозь кисть
    ctx.fillStyle='#5a4030'; ctx.fillRect(hx,hy-5,1,10);
    // большой палец поверх стержня с внешней стороны
    ctx.fillStyle=P.ink; ctx.fillRect(hx+f*2,hy-2,3,4);
    ctx.fillStyle=sp.skin||'#e8b48a'; ctx.fillRect(hx+f*2,hy-1,2,3);
  });
// ← r414.js:110

// ---------- 3) hugebag: чемодан СБОКУ от тела, рука на ручке; не прямоугольник поверх живота ----------
{ const prev=ACC.hugebag;
  ACC.hugebag={
    draw:(x,o)=>{
      const bw=o.bw||10, bh=Math.max(14,(o.bh||11)+6);
      const bx=Math.round(o.cx+bw/2+4), by=o.footY-bh;
      // корпус чемодана рядом с бедром
      box(x,bx-1,by-1,14,bh+2,P.ink);
      box(x,bx,by,12,bh,'#5a3d8a');
      box(x,bx,by+3,12,2,'#3d2766');
      box(x,bx,by+bh-4,12,2,'#3d2766');
      // ручка сверху
      box(x,bx+3,by-4,6,1,P.ink);
      box(x,bx+4,by-3,4,2,'#3d2766');
      // замок
      box(x,bx+5,by+6,2,2,'#ffd23f');
      // колёсики
      box(x,bx+1,o.footY-2,3,2,P.ink);
      box(x,bx+8,o.footY-2,3,2,P.ink);
    },
    hand:(x,o)=>{
      const bw=o.bw||10, bh=Math.max(14,(o.bh||11)+6);
      const hx=Math.round(o.cx+bw/2+4+6), hy=o.footY-bh-2;
      // рука к ручке (поверх тела)
      line(x,o.hand[0],o.hand[1],hx,hy,o.spec.top||'#6a8a4a',3);
      line(x,o.hand[0],o.hand[1],hx,hy,P.ink,1);
      disc(x,hx,hy,3,3,P.ink);
      disc(x,hx,hy,2,2,o.spec.skin||'#e8b48a');
    },
    flat:prev&&prev.flat
  };
  try{ SPRC.clear(); }catch(e){}
}
// ← r414.js:144

// лёгкая правка box (коробка на спине) — не накрывает лицо; оставить сбоку
{ const prev=ACC.box;
  ACC.box={
    draw:(x,o)=>{
      const bx=Math.round(o.cx-(o.bw||10)/2-10), by=o.shY-2+(o.p&&o.p.hy||0);
      box(x,bx-1,by-1,12,13,P.ink);
      box(x,bx,by,10,11,'#ffd23f');
      box(x,bx,by+3,10,2,'#e09a1a');
      box(x,bx+3,by-3,4,2,'#c87810'); // ручка
    },
    hand:prev&&prev.hand, flat:prev&&prev.flat
  };
  try{ SPRC.clear(); }catch(e){}
}
// ← r414.js:161



// hugebag NPC: стоять (idle/walk), не sit/down; рука на ручке уже в ACC.hugebag.hand
if(typeof mkNpc==='function') HOOK.wrap('mkNpc','npc.r414_162',function(_mk,...__a){ let [type,x,y]=__a; const e=_mk.apply(this,__a); try{
      if(type==='bag'||(e&&e.spec&&e.spec.acc&&e.spec.acc.includes('hugebag'))){
        e.sit=0; e.pin=0; e.stun=0; e.down=0; e.ko=0;
        if(e.set) e.set('idle'); else e.st='idle';
      }
    }catch(err){} return e; });
// ← r414.js:425

// ---------- 8) МЦД/платформа: мягкое разведение без телепортов / mid-cam pops ----------
function r414InSolid(z,x,y){
  const S=z.solids||z.solid||[];
  for(const s of S){ const x0=s.x!=null?s.x:s[0], y0=s.y!=null?s.y:s[1], x1=s.x2!=null?s.x2:(s.w!=null?x0+s.w:s[2]), y1=s.y2!=null?s.y2:(s.h!=null?y0+s.h:s[3]);
    if(x>=x0&&x<=x1&&y>=y0&&y<=y1) return true; }
  return false;
}
// ← r414.js:431
function r414UnmergeNpcs(z,dt){
  if(!z||!z.npcs||z.npcs.length<2) return;
  // только plat/mplat/mgate; mtrain не трогаем. Только мягкий Y (глубина), с откатом из solid.
  if(z.k!=='plat'&&z.k!=='mplat'&&z.k!=='mgate') return;
  const y0=(z.y0!=null?z.y0:0)+2, y1=(z.y1!=null?z.y1:H)-2;
  const arr=z.npcs.filter(e=>!e.sit&&!e.gone&&!e.hide&&!e.ghost&&!e.pin&&!e.board&&!e.atDoor);
  const minY=11, maxStep=.35;
  const k=Math.min(1,(dt||1/30)*5);
  for(let i=0;i<arr.length;i++) for(let j=i+1;j<arr.length;j++){
    const a=arr[i], b=arr[j];
    const ax=Math.abs(a.x-b.x), ay=Math.abs(a.y-b.y);
    if(ax>14||ay>=minY) continue;
    const need=Math.min(maxStep,(minY-ay)*.4*k);
    if(need<.04) continue;
    const ay0=a.y, by0=b.y;
    const mid=(y0+y1)*.5;
    if(a.y+b.y<mid*2){ a.y=clamp(a.y-need,y0,y1); b.y=clamp(b.y+need,y0,y1); }
    else { a.y=clamp(a.y+need,y0,y1); b.y=clamp(b.y-need,y0,y1); }
    if(r414InSolid(z,a.x,a.y)) a.y=ay0;
    if(r414InSolid(z,b.x,b.y)) b.y=by0;
    if(a.hy!=null) a.hy=a.y; if(b.hy!=null) b.hy=b.y;
  }
}
// ← r414.js:465


// ---------- 9) passage: flow-dodge героя может увести NPC за y0/y1 (npcstuck flo off=-13)
// узкий clamp на пол зоны после update; не замораживаем, не трогаем pin/seat/ghost
function r414PassFloor(z){
  if(!z||z.k!=='passage'||z.y0==null||z.y1==null) return;
  // headon: узкий коридор ny0..ny1; полный y0..y1 пересекает стены solids → sol fail
  const headon=z.flow==='headon'&&z.ny0!=null&&z.ny1!=null&&z.hx0!=null;
  for(const e of (z.npcs||[])){
    if(!e||e.ghost||e.seat||e.hide||(e.z>0)) continue;
    let lo=z.y0, hi=z.y1;
    if(headon&&(e.flow||e.x>z.hx0)){ lo=z.ny0; hi=z.ny1; }
    if(e.y<lo) e.y=lo; else if(e.y>hi) e.y=hi;
    if(e.hy!=null) e.hy=e.y;
  }
}
// ← r414.js:477
{ const Z=ZONES.passage; if(Z&&Z.update){ const _u=Z.update;
  Z.update=function(z,dt){ const r=_u.apply(this,arguments); try{ r414PassFloor(z); }catch(e){} return r; };
}}
// ← r414.js:481
window.__r414={ver:R414.ver, drawStop:r414DrawBusStopSign, lampXs:r414LampXs, clearLamp:r414ClearOfLamps, doorX:R414_DOOR_X, pickDoor:r414PickDoor, unmerge:r414UnmergeNpcs, passFloor:r414PassFloor};
// ← r415.js:14
function r414PassFloor(z){
  if(!z||z.k!=='passage'||z.y0==null||z.y1==null) return;
  // Только NPC (не hero). Не пакуем всех в ny каждый кадр.
  const headon=z.flow==='headon'&&z.ny0!=null&&z.ny1!=null&&z.hx0!=null;
  const inSolid=e=>{ for(const s of (z.solids||[])){ if(e.x>s[0]+2&&e.x<s[2]-2&&e.y>s[1]+1&&e.y<s[3]-1) return true; } return false; };
  for(const e of (z.npcs||[])){
    if(!e||e.ghost||e.seat||e.hide||(e.z>0)) continue;
    const off=e.y<z.y0-10||e.y>z.y1+10;
    if(!off&&!inSolid(e)) continue;
    let lo=z.y0, hi=z.y1;
    if(headon&&e.x>z.hx0){ lo=z.ny0; hi=z.ny1; }
    if(e.y<lo) e.y=lo; else if(e.y>hi) e.y=hi;
    if(inSolid(e)&&headon&&e.x>z.hx0) e.y=(z.ny0+z.ny1)*.5;
    if(e.hy!=null) e.hy=e.y;
  }
}
// ← r415.js:30
try{ if(window.__r414) __r414.passFloor=r414PassFloor; }catch(e){}
// ← r415.js:31
window.__r415={ver:R415.ver, passFloor:r414PassFloor};
// @a14-legacy-end
