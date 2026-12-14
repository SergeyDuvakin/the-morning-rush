// ---------- v3.1: карта — стилизованная пиксельная схема метро ----------
let mapPan=0, mapPanV=0; const MAPX={tf:null};
function tfSet(){ if(MAPX.tf) return MAPX.tf; MAPX.tf=new Set(); for(let i=0;i<24;i++) if(stationTrip(i).some(q=>q.k==='passage'&&q.title==='ПЕРЕХОД НА ДРУГУЮ ЛИНИЮ')) MAPX.tf.add(i); return MAPX.tf; }
function starPx(x,y,on){ const c=on?'#ffd23f':'#5a5068', R=[[0,-4,1],[-1,-3,3],[-4,-1,9],[-3,0,7],[-2,1,5],[-3,2,7],[-3,3,2],[2,3,2]]; ctx.fillStyle=P.ink; for(const [dx,dy,w] of R) ctx.fillRect(x+dx-1,y+dy-1,w+2,3); ctx.fillStyle=c; for(const [dx,dy,w] of R) ctx.fillRect(x+dx,y+dy,w,1); if(on){ ctx.fillStyle='#fff6a8'; ctx.fillRect(x-1,y-1,1,1); } }
