# cheremisenov.ru

Локальная копия сайта: главная страница, мем и проекты Flute Spacemania и Rainy Stadium. Адрес `/projects/volzhskie-treli/`, как и на сайте, перенаправляет на отдельный домен.

## Запуск

Нужен Node.js версии, совместимой с Vite 8 (20.19+ или 22.12+).

```sh
npm install
npm run dev
```

Откройте адрес, выведенный в терминале (обычно http://127.0.0.1:5173/). Для проверки собранной версии:

```sh
npm run build
npm run preview
```

Готовые файлы находятся в `dist/`. Сервер Vite при разработке и предпросмотре обрабатывает регистр в адресах страниц и перенаправляет неизвестные адреса на главную. При размещении `dist/` на другом сервере эти правила нужно настроить отдельно.

## Структура

- `index.html` — временная главная страница.
- `projects/flute-spacemania/index.html`, `main.js`, `motion.js`, `style.css` — исходники Flute Spacemania.
- `public/projects/flute-spacemania/` — модели, шрифт и изображения Flute Spacemania.
- `public/projects/rainystadium/` — страница Rainy Stadium и её ресурсы.
- `public/meme/index.html`, `public/rickroll.mp4`, `public/rickroll-poster.jpg` — страница мема и видео.
- Остальные файлы в `public/` сохранены с опубликованного сайта, чтобы старые прямые ссылки на ресурсы продолжали работать.
- `vite.config.js` — сборка страниц и локальные маршруты.

Сведения об использованных материалах Flute Spacemania — в `ASSET-CREDITS.md` и `BRAVURA-LICENSE.txt`.
