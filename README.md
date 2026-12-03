# YOUR Files — Sound Archive

Учебный веб-синтезатор. Интерфейс — архив из шести музыкальных папок. Оригинальная композиция After Hours (F minor, 124 BPM), без сэмплирования коммерческой записи. React + Vite + Tone.js (Web Audio API).

## Запуск

```sh
npm install
npm run dev
```

Откройте адрес из терминала. Play (или пробел вне элементов управления) запускает звук. Папки переключаются без остановки музыки. Крутилки работают перетаскиванием вверх/вниз или стрелками клавиатуры.

## Файлы

- 13 Music Synths: Bass level, Lead level, Lead release. Две малые круглые кнопки отключают Bass и Lead. Кнопка 13 сбрасывает три параметра.
- 02 Music Wave: формы волны двух голосов, Bass cutoff, Detune, Pulse width (для Square).
- 51 Ambient Layers: Texture, Reverb, Depth.
- 15 Master Mix: четыре независимых канала, уровни и Mute.
- 26 Rhythm Machine: Kick, Clap, Hat, 16 шагов, Drive, Swing.
- 22 Sound Effects: Delay, Feedback, Distortion, Filter.

Плюс открывает локальное сохранение/загрузку пресетов. Темп регулируется внизу. Кнопки Reset file возвращают параметры выбранного файла к исходным.

## Архитектура

`src/model.js` — параметры, расположение папок, оригинальная последовательность; `src/audio.js` — движок Tone.js; `src/main.js` — React-компоненты и состояние; `src/style.css` — оформление. `public/assets` — фрагменты предоставленных SVG: геометрия вкладок, типографика подвала, сетка и неподвижные части ручек основного экрана. Остальные экраны спроектированы в той же системе.

Bass → Lowpass → Distortion → Gain → Channel (pan L)

Lead → Lowpass → FeedbackDelay → Reverb → Gain → Channel (pan R)

Drums → Distortion → Channel; Ambient → Lowpass → Reverb → Gain → Channel.

Четыре канала → Master filter → Distortion → FeedbackDelay → Gain → Limiter → Output. Tone.Transport синхронизирует 64 шага; каждый голос играет собственную последовательность.

## Проверка и публикация

```sh
npm test
npm run build
npm run preview
```

В GitHub: создайте пустой репозиторий `your-files`, затем из папки проекта:

```sh
git init -b main
git add .
git commit -m "Initial Your Files synthesizer"
git remote add origin https://github.com/YOUR_USERNAME/your-files.git
git push -u origin main
```

В Settings → Pages → Build and deployment → Source выберите GitHub Actions. В Actions запустите Deploy Your Files, если не запустился автоматически. Включён workflow сборки Vite и публикации на Pages.

## Статус версии 0.1

Модульные тесты и синтаксис проверены. Установка npm-зависимостей и запуск сборки в среде подготовки недоступны из-за сетевого ограничения; финальную проверку звучания и сборки необходимо выполнить после `npm install`. Три исходных SVG использованы как основа; в предоставленных макетах Music Wave и Master Mix не было контролов, остальные панели разработаны по согласованному прототипу.
