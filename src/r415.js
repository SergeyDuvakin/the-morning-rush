// ================= R415 (v4.1.5): soft PassFloor — без плотной упаковки headon =================
// 4.1.4 r414PassFloor каждый кадр загонял всех NPC в ny0..ny1 → denser corridor → days_m3 wd_passage.
// Здесь только правка тех, кто вне пола (±10) или в solid. r414.js shipped без изменений.
'use strict';
const R415={ver:'4.1.5'};
if(typeof FB6!=='undefined') FB6.ver=R415.ver;
if(typeof R41!=='undefined') R41.ver=R415.ver;
// module identities
if(typeof R411!=='undefined') R411.ver='4.1.1';
if(typeof R412!=='undefined') R412.ver='4.1.2';
if(typeof R413!=='undefined') R413.ver='4.1.3';
if(typeof R414!=='undefined') R414.ver='4.1.4';
// A-14 (ТЗ v2.4, 4.1.8): живой код этого файла перенесён в доменные модули src/p_npc.js
// (карта — docs/ARCH_MAP.md). Здесь остались только объявление идентичности R415 и строки версий. Файл и его <script> уберёт I-04.
