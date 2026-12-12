# OpenRF Planner

**Открытый планировщик Wi-Fi покрытия для помещений — тепловые карты, стены, RF-зоны, несколько этажей и 382 реальные точки доступа.**

<p>
  <img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-22c55e">
  <img alt="No build step" src="https://img.shields.io/badge/build-none-38bdf8">
  <img alt="Tests" src="https://img.shields.io/badge/tests-48%20passing-34d399">
  <img alt="Presets" src="https://img.shields.io/badge/AP%20presets-382-a78bfa">
  <img alt="Wi-Fi 7" src="https://img.shields.io/badge/Wi--Fi%207-53%20devices-f472b6">
  <a href="https://frodon81.github.io/openrf-planner/"><img alt="Live demo" src="https://img.shields.io/badge/demo-live-38bdf8"></a>
</p>

![OpenRF Planner — интерфейс](docs/screenshots/hero-dark.svg)

**Демо:** https://frodon81.github.io/openrf-planner/

OpenRF Planner — это самостоятельная open-source реализация планировщика радиопокрытия внутри зданий.
Приложение работает целиком в браузере: один статический сайт без сборки, без бэкенда, без телеметрии.
Данные проекта хранятся локально (автосохранение в браузере + экспорт в JSON).

> Это **не** копия кода, ресурсов или ассетов IndoorRadioPlanner 2. Функциональность реализована
> «с чистого листа» по описанию класса задач и открытой документации; исходный бинарник использовался
> только для инвентаризации функций. Подробности — в [docs/ANALYSIS.md](docs/ANALYSIS.md).

---

## Возможности

### Планирование покрытия
- 9 типов предсказаний, переключаются мгновенно: **RSSI**, **вторичный сигнал**, **best server**,
  **SNR**, **C/(I+N)**, **внутриканальные помехи**, **число серверов**, **скорость** и **пинг**.
- Модель **ITU-R P.1238-11** (indoor) + затухание на стенах, RF-зонах и межэтажных перекрытиях.
- Расчёт в Web Worker, сетка 0.25–2 м, адаптивное ограничение числа ячеек.
- Несколько этажей: влияние AP с соседних этажей через floor loss.
- **Internet / WAN speed** и RTT, индивидуальный backhaul каждого AP ограничивают скорость и пинг.
- Направленные антенны: сектор, азимут и ширина луча с ослаблением назад.
- Статистика: % покрытия выше порога, средний RSSI, SNR P10, средняя скорость, средний и P95 пинг,
  зона обслуживания каждого AP.
- Интерфейс полностью на русском языке.

### Редактор плана
- Стены с 13 материалами (гипсокартон, кирпич, бетон, стекло, металл, лифтовая шахта…).
- RF-зоны 8 типов (переговорная, серверная, лестница, лифтовый холл…).
- Точки доступа, reference points, линейка, ластик, привязка к сетке и концам стен.
- Перетаскивание объектов, стрелки для точной подстройки, undo/redo (60 шагов).
- Подложка из PNG/JPG: загрузите план этажа, настройте прозрачность и обведите стены.
- Панорамирование, масштабирование колесом, авто-вписывание, масштабная линейка.
- Авто-распределение каналов по этажу (greedy, без пересечения спектра).
- Автоматическая расстановка AP по этажу эвристической сеткой (undo работает).
- Импорт walk-test замеров из CSV, слой survey-точек и калибровка модели по среднему остатку.

### Каталог оборудования
- **382 пресета**, **31 производитель**, **53 устройства Wi-Fi 7**, **148 роутеров**.
- Ubiquiti, TP-Link, Aruba, Cisco Meraki, Ruckus, EnGenius, Zyxel, Grandstream, Netgear,
  MikroTik, Huawei, Ruijie, Keenetic, ASUS, Xiaomi, eero, Google, Linksys, D-Link, Tenda,
  MERCUSYS, TRENDnet, Cambium, Extreme, Juniper Mist, Fortinet, Sophos, AVM FRITZ!,
  DrayTek, ZTE, H3C.
- В пресете: band-ы, пространственные потоки, типовой EIRP, усиление антенны, скорость порта.
- Любое поле редактируется у конкретной точки; значения EIRP — типовые, проверяйте по даташиту
  и местным регуляторным ограничениям.

### Проект и экспорт
- Автосохранение в `localStorage`, файл проекта `*.openrf.json`.
- Экспорт карты покрытия в PNG, таблицы AP в CSV и печатный HTML-отчёт (AP-таблица, KPI, параметры модели, карта).
- Тёмная и светлая темы, 5 палитр, легенда, probe-подсказка под курсором.
- Горячие клавиши, адаптивная вёрстка, работает офлайн.

### Чего пока нет
- Live-обследования с Wi-Fi-адаптера (импорт CSV-замеров уже есть).
- Расчёта LTE/5G/DECT/LoRa — фокус на Wi-Fi 2.4/5/6 ГГц.
- Онлайн-карт и спутниковых подложек; используется локальное изображение плана.
- Переключателя языка: интерфейс сейчас только русский, английское краткое описание — в README.

---

## Скриншоты

| Каталог точек доступа | Инспектор AP |
| --- | --- |
| ![Каталог](docs/screenshots/catalogue.svg) | ![Инспектор](docs/screenshots/inspector.svg) |

| Светлая тема | Демо-проект |
| --- | --- |
| ![Светлая тема](docs/screenshots/hero-light.svg) | ![Демо](docs/screenshots/hero-dark.svg) |

---

## Быстрый старт

Приложению нужен любой статический HTTP-сервер (ES-модули не работают через `file://`).

```bash
# Python (есть почти везде)
python -m http.server 4173

# или Node.js
npx serve -l 4173
```

Откройте <http://localhost:4173>. При первом запуске загружается демо-проект «Northwind office»
на два этажа: 11 AP, стены, RF-зоны и готовые карты покрытия.

На Windows можно просто дважды щёлкнуть `start.cmd` — он поднимет сервер и откроет браузер.

### Публикация на GitHub Pages

1. Создайте репозиторий и запушьте содержимое папки.
2. В `Settings → Pages → Build and deployment` выберите **GitHub Actions**
   (workflow уже лежит в `.github/workflows/pages.yml`).
3. Укажите свой репозиторий в `js/config.js` (`REPO_URL`), чтобы иконка GitHub вела на исходники.

Сайт — чистая статика, поэтому подойдёт любой хостинг: Netlify, Cloudflare Pages, Vercel и т. п.

---

## Управление

| Действие | Клавиша |
| --- | --- |
| Выбор / перемещение | `V` |
| Панорамирование | `H` или `Space` + перетаскивание |
| Стена | `W` (Shift — фиксация оси) |
| RF-зона | `Z` (Enter / двойной клик — завершить) |
| Точка доступа | `A` |
| Reference point | `R` |
| Линейка | `M` |
| Ластик | `E` |
| Удалить выбранное | `Delete` |
| Сдвиг на 0.1 / 1 м | стрелки / `Shift` + стрелки |
| Undo / Redo | `Ctrl+Z` / `Ctrl+Shift+Z` |
| Новый / открыть / сохранить | `Ctrl+N` / `Ctrl+O` / `Ctrl+S` |
| Пересчитать покрытие | `Ctrl+Enter` |
| Вписать план | `F` |
| Тип предсказания | `1…9` |
| Справка | `?` |

Колесо мыши — масштаб, перетаскивание пустого места — панорама, `Esc` — отмена инструмента.

---

## Как считается покрытие

```
PL(d) = 20·log10(f[MHz]) + 10·n·log10(d[m]) + Lf − 28
RSSI  = Ptx + Gant − Lcable − PL − Lwalls − Lzones − Lfloor
Noise = −174 + 10·log10(BW[Hz]) + NF
SNR   = RSSI_best − Noise
C/(I+N) = RSSI_best − 10·log10(Σ P_interf + P_noise)
```

- `n` зависит от среды (office / commercial / residential) и диапазона.
- Затухание стен берётся из таблицы материалов отдельно для 2.4 / 5 / 6 ГГц.
- RF-зона добавляет потери, если сигнал входит в неё извне.
- Межэтажные AP учитываются через floor loss (по умолчанию 15 дБ на этаж).
- Скорость и пинг считаются по стандарту (Wi-Fi 5/6/6E/7), лестнице MCS, числу поднесущих,
  ширине канала, MIMO, загрузке эфира и ограничениям WAN / backhaul.
- Пинг = RTT WAN + доступ Wi-Fi + очередь/повторы + сериализация пакета; это проектная оценка.

Подробности и допущения: [docs/PROPAGATION.md](docs/PROPAGATION.md).

**Важно:** это модель, а не измерение. Для приёмки используйте пассивное обследование
и реальные замеры; результаты зависят от материалов, мебели, людей и настроек радио.

---

## Структура репозитория

```
index.html              — оболочка приложения и SVG-иконки
css/app.css             — темы, панели, инспектор, адаптивность
js/
  main.js               — инициализация, горячие клавиши, файловые операции
  state.js              — схема проекта, демо-данные, undo/redo, автосохранение
  editor.js             — инструменты, hit-testing, перетаскивание, viewport
  render.js             — отрисовка плана, стен, зон, AP и тепловой карты
  engine.js             — расчёт покрытия (чистые функции, покрыты тестами)
  heatmap.worker.js     — Web Worker-обёртка движка
  heatmap.js            — планировщик расчётов и выборка значений
  propagation.js        — ITU-R P.1238, материалы, MCS, шум
  channels.js           — каналы 2.4/5/6 ГГц и перекрытие спектра
  presets.js            - каталог из 382 точек доступа
  metrics.js            — типы предсказаний и форматирование
  palette.js            — цветовые шкалы
  ui.js                 — панели, инспектор, диалоги, легенда
  export.js             — PNG, JSON, HTML-отчёт
  config.js             — REPO_URL и версия
tests/                  — node:test: геометрия, модель, каталог, демо-проект
examples/               — демо-проект в формате .openrf.json
docs/                   — архитектура, модель, анализ оригинала
```

Подробнее: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
Пошаговое руководство на русском: [docs/GUIDE.ru.md](docs/GUIDE.ru.md).

---

## Разработка и тесты

```bash
npm test          # 48 тестов (node:test), без зависимостей
npm run check     # синтаксическая проверка модулей
npm start         # статический сервер на :4173
```

Требуется Node.js ≥ 18 для тестов; для работы приложения — только современный браузер
(Chrome/Edge/Firefox/Safari с ES-модулями и Web Workers).

### Как добавить точку доступа

Добавьте строку в `js/presets.js`:

```js
ap('Vendor', 'Model', 'ceiling', 'Wi-Fi 7', 2025, 6,
   { '2.4': [2, 24], '5': [4, 29], '6': [2, 27] }, 2500,
   'Короткое описание');
```

Формат: `bands: { band: [потоки, типовой EIRP dBm] }`. После изменения прогоните `npm test` —
тест проверит уникальность id, диапазоны EIRP, потоков и наличие Wi-Fi 7.
Подробнее: [docs/PRESETS.md](docs/PRESETS.md).

---

## English summary

OpenRF Planner is a free, open-source, static web app for indoor Wi-Fi coverage planning with a
Russian-language UI. It renders interactive heat maps (RSSI, SNR, CINR, interference, servers,
throughput and estimated ping) over a 2D floor plan with editable walls, RF zones, multi-floor loss
and 382 real access point presets (31 vendors, 53 Wi-Fi 7). Projects autosave locally and can be
exported as JSON, PNG or a printable HTML report. The prediction engine implements ITU-R P.1238
indoors with per-material wall attenuation, channel-overlap interference and a standards-aware
Wi-Fi 5/6/6E/7 rate/latency model.

Run `python -m http.server 4173`, open the page, and edit the demo project. No build step,
no backend, no tracking. MIT licensed.

---

## Лицензия

[MIT](LICENSE) © OpenRF Planner contributors.

Репозиторий: <https://github.com/frodon81/openrf-planner> ·
Демо: <https://frodon81.github.io/openrf-planner/>

Названия производителей и моделей принадлежат их владельцам и используются только для
идентификации оборудования. Проект не аффилирован с IndoorRadioPlanner / Center of
Telecommunication Technologies.
