import fs from 'node:fs'
const release = JSON.parse(fs.readFileSync('dist/build.json'))
const scenes = [
  ['Главная', 'visual/chromium-844-390-title'],
  ['Пролог', 'visual/chromium-844-390-play-lesson'],
  ['Карточка', 'visual/chromium-844-390-route'],
  ['Каталог', 'visual/chromium-844-390-catalog'],
  ['Условия открытия', 'visual/chromium-844-390-locked'],
  ['Все пересадки', 'matrix/chromium-card-R08'],
  ['Продолжение', 'matrix/chromium-resume-exit'],
  ['Герои', 'visual/chromium-844-390-heroes'],
  ['Улица', 'journey/street1'],
  ['Светофор', 'touch/right-traffic'],
  ['Зебра', 'touch/right-cross'],
  ['Касса', 'touch/right-desk'],
  ['Оплата', 'touch/right-gate'],
  ['Ожидание у двери', 'touch/right-platform'],
  ['Автобус', 'matrix/chromium-play-bus'],
  ['МЦД', 'matrix/chromium-play-mcd'],
  ['Турникет', 'journey/gate'],
  ['Эскалатор', 'journey/escalator'],
  ['Платформа', 'journey/platform'],
  ['Вагон', 'journey/car'],
  ['Пересадка', 'matrix/chromium-play-transfer'],
  ['МЦК', 'matrix/chromium-play-mck'],
  ['Бизнес-центр', 'matrix/chromium-play-office'],
  ['Светофор · зелёный', 'scenes/chromium/green'],
  ['Самокат', 'scenes/chromium/scooter'],
  ['Посадка в автобус', 'scenes/chromium/openbus'],
  ['Вход в метро', 'scenes/chromium/board'],
  ['Промежуточная остановка', 'scenes/chromium/intermediate'],
  ['Поручень', 'scenes/chromium/grip'],
  ['Место освободилось', 'scenes/chromium/free'],
  ['Сиденье', 'scenes/chromium/sit'],
  ['Уступил', 'scenes/chromium/gave'],
  ['Хлеб и соль', 'scenes/chromium/shop'],
  ['Покупки', 'scenes/chromium/bag'],
  ['Парк', 'scenes/chromium/park'],
  ['Дача', 'scenes/chromium/garden'],
  ['Финиш', 'journey/result'],
  ['Выходной', 'matrix/chromium-weekend'],
  ['Левая рука', 'matrix/chromium-large-play'],
  ['Настройки', 'visual/webkit-568-320-settings']
]
const html =
  '<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Давка до работы · Кадры альфы</title><style>*{box-sizing:border-box}body{font:16px/1.5 system-ui;color:#fff6db;background:#101522;max-width:1120px;padding:2vw;margin:auto}h1{line-height:1.04;font-size:clamp(30px,5vw,54px);margin:18px 0}b{color:#ffca45}p{color:#b4c8dd}nav{display:flex;flex-wrap:wrap;gap:6px;margin:18px 0}button,a{color:white;background:#2d415d;font:600 14px/1.25 system-ui;padding:8px 13px;border:none;border-radius:4px;cursor:pointer;min-height:44px}button.on,a{background:#ffca45;color:#17243a}img{margin:auto;display:block;width:100%;max-width:100%;image-rendering:pixelated;height:auto;image-rendering:pixelated}figure{padding:1vw;background:#17243a;margin:0}footer{display:flex;align-items:center;justify-content:space-between;margin:16px 0}a{display:inline-flex;align-items:center;text-decoration:none}</style><b>КАДРЫ ИГРЫ · ' +
  release.version +
  '</b><h1>Давка до работы</h1><p>Снимки локальной сборки и сквозной проверки. Листайте стрелками или выберите экран.</p><figure><img id="frame" alt="Главная"></figure><footer><button id="prev">← Назад</button><b id="counter"></b><button id="next">Вперёд →</button></footer><nav>' +
  scenes
    .map(
      ([name, file], i) =>
        '<button data-src="data:image/png;base64,' +
        fs.readFileSync('reports/' + file + '.png').toString('base64') +
        '" data-index="' +
        i +
        '">' +
        name +
        '</button>'
    )
    .join('') +
  '</nav><a href="http://127.0.0.1:5185/">Открыть локальную игру ↗</a><p>Стенд работает на компьютере разработчика при запущенном Vite. Редакция ' +
  release.revision +
  '.</p><script>const items=[...document.querySelectorAll("nav button")],img=document.querySelector("img");let current=0;function show(n){current=(n+items.length)%items.length;const button=items[current];img.src=button.dataset.src;img.alt=button.textContent;counter.textContent=(current+1)+" / "+items.length+" · "+button.textContent;items.forEach((v,i)=>v.classList.toggle("on",i===current))}items.forEach((b,i)=>b.onclick=()=>show(i));prev.onclick=()=>show(current-1);next.onclick=()=>show(current+1);window.onkeydown=e=>{if(e.key==="ArrowLeft")show(current-1);if(e.key==="ArrowRight")show(current+1)};show(0)</script></html>'
fs.writeFileSync('reports/gallery.html', html)
