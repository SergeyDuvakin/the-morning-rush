'use strict';
// ================= ОТРИСОВКА ПОЕЗДКИ: фоны зон, актёры, HUD, кнопки =================
const HBC=new Map();
function hallBG(z,o={}){ const cam=G.cam, lc=LINE_COL[TR.line%10]; const wallB=FY0-4; const px=Math.floor(cam*.6);
  const wall=o.wall||'#d9cfb4', grout=o.grout||'#c2b594', key=W+'|'+wallB+'|'+wall+'|'+grout+'|'+lc; let c=HBC.get(key);
  if(!c){ if(HBC.size>40) HBC.clear(); const SW=Math.ceil(W)+320; const [cv,x]=mkc(SW,wallB); x.fillStyle=wall; x.fillRect(0,0,SW,wallB); x.fillStyle=grout;
    for(let y=5;y<wallB;y+=10) x.fillRect(0,y,SW,1); for(let y=5,r=0;y<wallB;y+=10,r++) for(let xx=-((r%2)*10);xx<SW;xx+=20) x.fillRect(xx,y,1,10);
    x.fillStyle=lc; x.fillRect(0,wallB-30,SW,5); x.fillStyle=shade(lc,-.4); for(let xx=0;xx<SW;xx+=10) x.fillRect(xx,wallB-30,5,2);
    x.fillStyle=shade(wall,-.3); x.fillRect(0,wallB-8,SW,8);
    for(let i=0;i*64<SW+64;i++){ const lx=i*64+20; x.fillStyle=P.ink; x.fillRect(lx-9,2,22,5); x.fillStyle=P.lampHot; x.fillRect(lx-8,3,20,3); }
    c=cv; HBC.set(key,c); }
  ctx.drawImage(c,-(((px%320)+320)%320),0);
  wallFog(wallB);
  ctx.fillStyle=o.floor||'#7a7080'; ctx.fillRect(0,wallB,W,H-wallB); ctx.fillStyle=P.ink; ctx.fillRect(0,wallB,W,1); persFloor(cam,o.floor2||'#6a6070',34); }
function hallLight(){ floorAO(); lampPools(G.cam); }
window.SIGN_Y=()=>Math.max(66,Math.min(FY0-60,Math.round(H*.24)));
function wallSign(x,y,w,h,txt,col,tcol='#fff',size=8){ w=Math.max(w,Math.ceil(txtW(txt,size))+12); /* M6: табличка не уже текста */ const sx=Math.round(x-G.cam); if(sx+w<-10||sx>W+10) return; ctx.fillStyle=P.ink; ctx.fillRect(sx-1,y-1,w+2,h+2); ctx.fillStyle=col; ctx.fillRect(sx,y,w,h); G.labels.push([txt,sx+w/2,y+h/2,size,tcol]); }
function drawTripActors(list){ const fy=a=>a.ry!==undefined?a.ry:a.y, arr=[...list].sort((a,b)=>fy(a)-fy(b)||a.y-b.y); for(const a of arr){ if(a.hide) continue; const soft=a.inSoft&&a!==G.hero; if(soft) ctx.globalAlpha=.5; // V33-4: NPC в зоне джойстика/кнопок — полупрозрачный
    if(a===G.hero){ ctx.save(); window.__silh=1; for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]]){ ctx.save(); ctx.translate(dx,dy); drawActor(a); ctx.restore(); } window.__silh=0; ctx.restore(); }
    drawActor(a); const sx=Math.round(a.x-G.cam), sy=Math.round(a.y-a.z);
    if(a.bub>0&&a.bubS&&sx>-4&&sx<W+4){ const bw6=txtW(a.bubS,7)/2+6, bx6=Math.round(Math.max(SA.l+bw6,Math.min(W-SA.r-bw6,sx))); a.bubX=bx6+G.cam; G.labels.push([a.bubS,bx6,sy-58,7,a.bubC||'#fff','center',P.ink]); } /* M6: реплики не обрезаются краем экрана */
    if(a.mark) { const bob=Math.round(Math.sin(G.t*6)*2); ctx.fillStyle=P.ink; ctx.fillRect(sx-4,sy-66+bob,9,9); ctx.fillStyle=a.mark; ctx.fillRect(sx-3,sy-65+bob,7,7); }
    if(soft) ctx.globalAlpha=1;
  } }
// мигающая стрелка-цель
function goalArrow(x,y,col=P.neonLime){ const sx=Math.round(x-G.cam+(G.layX||0)), b=Math.round(Math.sin(G.t*8)*2); if(sx<-10){ arrowEdge(4,y,-1,col); return; } if(sx>W+10){ arrowEdge(W-14,y,1,col); return; } (G.goals=G.goals||[]).push({x:sx-5,y:y-18,w:11,h:14}); ctx.fillStyle=P.ink; ctx.fillRect(sx-5,y-16+b,11,8); ctx.fillRect(sx-2,y-8+b,5,4); ctx.fillStyle=col; ctx.fillRect(sx-4,y-15+b,9,6); ctx.fillRect(sx-1,y-9+b,3,3); }
function arrowEdge(x,y,d,col){ const b=Math.round(Math.sin(G.t*8)*2); (G.goals=G.goals||[]).push({x:x-3,y:y-6,w:16,h:12,edge:1}); ctx.fillStyle=P.ink; ctx.fillRect(x-1+b*d,y-6,12,12); ctx.fillStyle=col; for(let i=0;i<5;i++) ctx.fillRect(x+(d>0?i:4-i)+b*d,y-4+i,2,9-i*2); }
function tripHUD(){} // I-02: заменено в ui31.js (тело удалено, имя оставлено: его оборачивают)
const ZONE_ICON={gate:'В',esc:'Э',passage:'П',plat:'Ж',car:'Ш',exitz:'⇧',xfer:'←'};
function actBtn(label,x,y,w,h,col,id,pulse){ ctx.fillStyle=P.ink; ctx.fillRect(x-2,y-2,w+4,h+4); ctx.fillStyle=shade(col,-.35); ctx.fillRect(x,y+3,w,h-3); ctx.fillStyle=pulse?shade(col,.2):col; ctx.fillRect(x,y,w,h-4); ctx.fillStyle='#ffffff40'; ctx.fillRect(x+2,y+2,w-4,2);
  G.labels.push([label,x+w/2,y+h/2-1,8,'#fff']); buttons.push({x,y,w,h,id:'trip'+id,cb:()=>tripPress(id)}); }
function drawTrip(){ G.labels=[]; G.goals=[]; buttons=[]; const z=TR.z; if(!z) return;
  const shx=G.shake>0?Math.round(rnd(-G.shake,G.shake)):0; ctx.save(); ctx.translate(shx,0);
  ZONES[z.k].draw(z);
  drawParts(); ctx.restore(); vignette(); drawPops();
  if(z.letterbox){ ctx.fillStyle='#000'; ctx.fillRect(0,0,W,14); ctx.fillRect(0,H-14,W,14); }
  if(TR.fade>0){ ctx.fillStyle='rgba(10,6,20,'+Math.min(1,TR.fade*2)+')'; ctx.fillRect(0,0,W,H); }
  if(TR.next>0){ const k=1-TR.next/.55; ctx.fillStyle='rgba(10,6,20,'+k+')'; ctx.fillRect(0,0,W,H); const nz=TR.zones[TR.zi+1]; if(nz) G.labels.push(['→ '+(nz.title||ZONES[nz.k].title(nz)),W/2,H/2,12,P.edge]); }
  if(!G.noHud) tripHUD();
  if(paused) drawPause(); }
