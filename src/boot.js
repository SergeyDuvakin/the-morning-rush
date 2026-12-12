'use strict';
// ================= ЗАПУСК =================
// A-13: атласы — PNG в art/atlas/; первый кадр ждёт их готовности, но не дольше 1,5 с (дальше запасная отрисовка, как раньше до onload)
toTitle(); ATL4_LOAD(1500).then(()=>requestAnimationFrame(loop));
window.__g={G,EX,get W(){return W},get H(){return H},get SC(){return SC},get DPR(){return DPR},SA,LEVELS,startLevel,startExit,toMap,toTitle,startCut,heroAct:e=>heroAct(G.hero,e),save,get buttons(){return buttons},set paused(v){paused=v},get scene(){return G.scene},set mapLine(v){mapLine=v},set mapSel(v){mapSel=v},rescale,FULL_MAP,set heroId(v){heroId=v},get portrait(){return portrait},endCut:()=>CUT&&endCut()};
