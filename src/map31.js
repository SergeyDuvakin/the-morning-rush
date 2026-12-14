// ---------- v3.1: карта — стилизованная пиксельная схема метро ----------
let mapPan=0, mapPanV=0; const MAPX={tf:null};
function tfSet(){ if(MAPX.tf) return MAPX.tf; MAPX.tf=new Set(); for(let i=0;i<24;i++) if(stationTrip(i).some(q=>q.k==='passage'&&q.title==='ПЕРЕХОД НА ДРУГУЮ ЛИНИЮ')) MAPX.tf.add(i); return MAPX.tf; }
function padlock(x,y){ ctx.fillStyle=P.ink; ctx.fillRect(x-4,y-1,9,7); ctx.fillRect(x-3,y-5,7,2); ctx.fillRect(x-3,y-5,2,5); ctx.fillRect(x+2,y-5,2,5); ctx.fillStyle='#d8a020'; ctx.fillRect(x-3,y,7,5); ctx.fillStyle=P.ink; ctx.fillRect(x,y+1,1,2); }
function starPx(x,y,on){ const c=on?'#ffd23f':'#5a5068', R=[[0,-4,1],[-1,-3,3],[-4,-1,9],[-3,0,7],[-2,1,5],[-3,2,7],[-3,3,2],[2,3,2]]; ctx.fillStyle=P.ink; for(const [dx,dy,w] of R) ctx.fillRect(x+dx-1,y+dy-1,w+2,3); ctx.fillStyle=c; for(const [dx,dy,w] of R) ctx.fillRect(x+dx,y+dy,w,1); if(on){ ctx.fillStyle='#fff6a8'; ctx.fillRect(x-1,y-1,1,1); } }
function mapPts(line,x0,x1,ym,amp){ const a=[]; for(let i=0;i<8;i++){ const t=i/7; a.push({x:Math.round(x0+(x1-x0)*t),y:Math.round(ym+Math.sin(t*Math.PI*1.6+line*1.3)*amp)}); } return a; }
function lerpPath(pts,t){ const f=Math.max(0,Math.min(.9999,t))*(pts.length-1), i=Math.floor(f), k=f-i; return {x:pts[i].x+(pts[i+1].x-pts[i].x)*k,y:pts[i].y+(pts[i+1].y-pts[i].y)*k}; }
function thickLine(pts,col,w){ for(let i=0;i<pts.length-1;i++){ const a=pts[i], b=pts[i+1], n=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/2); for(let s=0;s<=n;s++){ const x=a.x+(b.x-a.x)*s/n, y=a.y+(b.y-a.y)*s/n; ctx.fillStyle=col; ctx.fillRect(Math.round(x-w/2),Math.round(y-w/2),w,w); } } }
