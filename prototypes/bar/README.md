# Fallen Reich · Чикаго — Индианаполис

В папке prototypes/bar на Node.js 24 выполнить `node build.mjs`, затем `node check-web.mjs` и `node smoke.mjs`. Из корня выполнить `node --test test/campaign.test.mjs`.

Layero публикует prototypes/bar в режиме Static (no build). В коммит включать сгенерированные файлы JS рядом с TS. Источник маршрута — src/campaign.mjs в корне репозитория. Сборка обновляет его копию в src/game/campaign.ts. Файл dist/Millies-Bar.html содержит автономную версию всей связки.

Для старта с переулка выбрать «Новая игра». Для проверки бара отдельно выбрать «Бар Милли». После пятой волны доступен выезд в Индианаполис. Заезд использует отдельный документ drive.html. Движение стрелками или A/D, пауза Esc, повтор R.
