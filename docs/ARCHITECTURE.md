# Архитектура

## Обзор

OpenRF Planner — статическое SPA без сборки и зависимостей. Браузер загружает `index.html`,
ES-модули из `js/` и стили из `css/`. Расчёт покрытия выполняется в Web Worker, чтобы
интерфейс не блокировался на больших сетках.

```
                    ┌──────────────────────────────┐
                    │           index.html         │
                    │  topbar · sidebar · stage    │
                    └──────────────┬───────────────┘
                                   │
        ┌──────────────────────────┼──────────────────────────┐
        │                          │                          │
   ┌────▼─────┐              ┌─────▼──────┐             ┌─────▼─────┐
   │  state   │◄────────────►│    ui.js   │             │ editor.js │
   │  Store   │  subscribe   │  панели,   │             │ canvas,   │
   │ undo/redo│              │ инспектор  │             │ tools     │
   └────┬─────┘              └─────┬──────┘             └─────┬─────┘
        │                          │                          │
        │ project                  │ DOM                      │ view
        │                          │                          │
   ┌────▼──────────────────────────▼──────────────────────────▼─────┐
   │                         render.js (Canvas 2D)                  │
   │  план → сетка → heatmap → зоны → стены → AP → выделение       │
   └──────────────────────────────▲─────────────────────────────────┘
                                  │ result
                       ┌──────────┴───────────┐
                       │      heatmap.js      │  debounce, request id,
                       │  (main thread)       │  transferable buffers
                       └──────────┬───────────┘
                                  │ postMessage
                       ┌──────────▼───────────┐
                       │  heatmap.worker.js   │
                       │      engine.js       │  чистые функции
                       └──────────────────────┘
```

## Поток данных

1. Пользователь меняет объект через `editor.js` или `ui.js`.
2. Мутация проходит через `Store.commit()` / `checkpoint()` / `endEdit()`, что
   обновляет проект, историю и подписчиков.
3. `main.js` подписан на Store: перерисовывает UI, планирует пересчёт (`heatmap.schedule`).
4. `heatmap.js` собирает компактный payload (без изображений плана), отправляет в Worker.
5. Worker считает все слои сразу и возвращает типизированные массивы через transferables.
6. `main.js` получает результат, обновляет легенду/инспектор; `render.js` рисует heatmap
   из кэша цветов (переключение слоя не требует пересчёта).

Переключение типа предсказания — это только перекраска: все метрики уже посчитаны в одном
проходе (RSSI, secondary, best, SNR, CINR, interference, servers, throughput, latency).

## Схема проекта

```jsonc
{
  "schema": "openrf-planner/1",
  "meta": { "name": "…", "client": "…", "author": "…", "address": "…", "notes": "…" },
  "settings": {
    "environment": "office",
    "resolution": 0.5,
    "thresholdDbm": -67,
    "serverThresholdDbm": -75,
    "floorLossDb": 15,
    "noiseFigure": 7,
    "prediction": "rssi",
    "palette": "aurora",
    "autoCalc": true,
    "showHeatmap": true
  },
  "floors": [{
    "id": "floor_x",
    "name": "Ground floor",
    "elevation": 0,
    "bounds": { "w": 42, "h": 28 },
    "plan": { "image": "data:image/png;base64,…", "x": 0, "y": 0, "w": 42, "h": 28, "opacity": 0.55 },
    "walls": [{ "id": "wall_x", "a": { "x": 0, "y": 0 }, "b": { "x": 10, "y": 0 },
                "materialId": "brick100", "thickness": 0.1 }],
    "zones": [{ "id": "zone_x", "name": "Meeting room", "type": "meeting",
                "points": [{ "x": 0, "y": 0 }] }],
    "aps": [{ "id": "ap_x", "presetId": "ubiquiti-unifi-u7-pro-…", "name": "AP-1",
              "ssid": "Corp", "x": 6, "y": 4.5, "band": "5", "channel": 36, "width": 80,
              "txPower": 20.5, "antennaGain": 6, "streams": 2, "portMbps": 2500,
              "uplinkMbps": 0, "antennaPattern": "omni", "azimuthDeg": 0, "beamwidthDeg": 90,
              "enabled": true, "color": "#22d3ee", "heightM": 2.8 }],
    "refPoints": [], "survey": [{ "x": 5, "y": 10, "rssi": -58, "label": "lobby" }]
  }],
  "activeFloorId": "floor_x"
}
```

`normalizeProject()` заполняет отсутствующие поля, поэтому старые файлы и частичные
JSON не ломают приложение. `schema` фиксирует версию формата.

## Модули

| Модуль | Ответственность |
| --- | --- |
| `state.js` | Схема, демо-проект, Store, undo/redo, localStorage, нормализация, авто-расстановка |
| `engine.js` | Чистый расчёт: сетка, стены, зоны, этажи, WAN/backhaul, метрики, статистика |
| `propagation.js` | ITU-R P.1238, материалы, зоны, шум, MCS, throughput, диаграмма антенны |
| `channels.js` | Планы каналов, частоты, перекрытие спектра |
| `geometry.js` | Пересечения, полигоны, расстояния, снап |
| `heatmap.js` | Очередь расчётов, Worker, выборка значений |
| `render.js` | Canvas: план, heatmap, стены, зоны, AP, survey-точки, выделение, легенда |
| `editor.js` | Инструменты, hit-testing, viewport, drag, клавиши |
| `ui.js` | Панели, инспектор, каталог, survey-импорт, легенда, диалоги, тосты |
| `export.js` | PNG, CSV, HTML-отчёт |
| `main.js` | Bootstrap, горячие клавиши, файловые операции |

## Store и история

- `commit(label, fn)` — снимок проекта в undo-стек, мутация, событие `change`.
- `checkpoint(label)` — снимок без события (начало drag).
- `touch('preview')` — событие без снимка (промежуточные кадры drag).
- `endEdit()` — завершение drag: одно событие `change` и автосохранение.
- Undo/redo хранит до 60 полных снимков; проект небольшой, поэтому это дёшево.

События: `change`, `preview`, `selection`, `ui`, `prediction`, `floor`, `load`, `undo`, `redo`.
`main.js` реагирует по-разному: например, `preview` не запускает пересчёт, а `load` — вписывает
план и считает покрытие.

## Производительность

- Сетка ограничена 240 000 ячеек; при превышении разрешение автоматически укрупняется.
- Демо 42 × 28 м при 0.5 м — 4 704 ячейки, расчёт ~10–40 мс в Worker.
- Стены предварительно получают bbox; проверяются только пересекающиеся.
- Heatmap рисуется в маленький offscreen-canvas `cols × rows` и масштабируется с билинейной
  интерполяцией; результаты кэшируются по `(result, prediction, palette)`.
- Перерисовка — через `requestAnimationFrame`, не чаще кадра.

## Приватность и безопасность

- Нет бэкенда, аналитики, внешних запросов и CDN.
- Проект хранится в `localStorage` и в экспортированном файле; изображение плана — data URL.
- Пользовательские строки экранируются при вставке в HTML (`escapeHtml`).
- HTML-отчёт открывается в новом окне и не выполняет пользовательский код.
- Риск: изображение плана может содержать конфиденциальные данные — не публикуйте проект
  и скриншоты без проверки.

## Совместимость

Chrome/Edge 90+, Firefox 90+, Safari 15+ (ES-модули, Web Workers, `structuredClone`,
`ResizeObserver`, Canvas 2D). При отсутствии Worker приложение считает на главном потоке.

## Точки расширения

- **Материал стены** — `WALL_MATERIALS` в `propagation.js` (цвет, толщина, потери по band-ам).
- **Тип RF-зоны** — `ZONE_TYPES`.
- **Предсказание** — добавить слой в `engine.js`, метаданные в `metrics.js`, при необходимости
  ветку раскраски в `render.js`.
- **Пресет AP** — одна строка в `presets.js` (см. `docs/PRESETS.md`).
- **Экспорт** — `export.js`.
- **Локализация** — строки UI пока в разметке/`ui.js`; вынос в словарь — запланированный рефакторинг.

## Тестирование

`node:test` без зависимостей: геометрия, каналы, модель, движок (включая стены/зоны/этажи),
каталог пресетов и демо-проект. Тесты запускаются в CI. UI проверяется вручную и через
браузерный smoke-тест (см. `CONTRIBUTING.md`).
