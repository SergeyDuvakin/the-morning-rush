// ================= ver.js — единая версия сборки (A-02, ТЗ v2.2) =================
// Подключается последним перед boot.js. Единственный источник версии: титул читает FB6.ver (fb6.js), он = BUILD.ver.
// commit и date проставляет deploy_v5.sh из тега live-<ver> (commit — 7 hex коммита тега, date — его дата, МСК).
// В dev-копии до деплоя стоят локальные значения 'local'. Идентичности R411…R415.ver не трогаем; новые модули .ver не пишут.
'use strict';
const BUILD={ver:'4.1.7',commit:'98b812f',date:'12.12.2026 17:03 МСК'};
window.BUILD=BUILD;
FB6.ver=R41.ver=BUILD.ver;
