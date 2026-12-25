// Всё содержание профиля. Поменяй текст здесь и запушь: картинки и README пересоберутся сами.
//
// Новый публичный репозиторий добавлять сюда не нужно. Как только у него есть описание (About)
// на GitHub, он появится в профиле сам. Чтобы спрятать его, впиши имя в `hidden`.

export const user = 'Kasatken';

export const hero = {
  name: 'EVGENII',
  role: 'Касаткин. Fullstack-разработчик',
  line: 'Продукты на TypeScript, исследования на Python',
};

// `art` выбирает рисунок из scripts/slabs.mjs, `repo` связывает карточку с репозиторием.
export const projects = [
  {
    repo: 'blind-zone',
    title: 'Слепая зона',
    text: 'Какие экзопланеты пропускает поиск в данных NASA TESS. Спрячь свою планету, и нейросеть поищет её прямо в браузере.',
    url: 'https://kasatken.github.io/blind-zone/',
    art: 'transit',
    tone: 'ink',
  },
  {
    repo: 'arxiv-citation-forecast',
    title: ['Прогноз', 'цитирований'],
    text: 'В день публикации угадывает, какие статьи про RAG и LLM-агентов станут самыми цитируемыми. Проверено на 12 632 статьях.',
    url: 'https://github.com/Kasatken/arxiv-citation-forecast',
    art: 'citations',
    tone: 'foam',
  },
  {
    repo: 'residual-risk',
    title: 'Узнать без ФИО',
    text: 'Можно ли найти человека по тексту, из которого убрали имя. Расчёт по 281 тысяче анкет Росстата.',
    url: 'https://github.com/Kasatken/residual-risk',
    art: 'crowd',
    tone: 'azure',
  },
  {
    repo: 'DotsWeather',
    title: 'Погода PX',
    text: 'Погода из пикселей. Сверяет прогнозы нескольких служб и помнит каждый день с 1940 года.',
    url: 'https://github.com/Kasatken/DotsWeather',
    art: 'pixels',
    tone: 'cyan',
  },
  {
    repo: 'uptime-monitor',
    title: 'Vigil',
    text: 'Следит за сайтами, портами, DNS и cron-задачами. Статус обновляется по WebSocket, тревоги приходят в Telegram.',
    url: 'https://github.com/Kasatken/uptime-monitor',
    art: 'uptime',
    tone: 'deep',
  },
  {
    repo: 'tender-agent',
    title: 'Tender Agent',
    text: 'Разбирает закупки по 44-ФЗ и 223-ФЗ: подходит ли компания, чего не хватает. Каждый вывод с дословной цитатой.',
    url: 'https://github.com/Kasatken/tender-agent',
    art: 'quote',
    tone: 'foam',
  },
  {
    repo: 'Pocketsecretar',
    title: ['Карманный', 'секретарь'],
    text: 'ИИ-планировщик, который планирует человека, а не задачи. Победитель Demo Day Junior, финалист ASI.',
    url: 'https://pocketsecret-demo.vercel.app/app',
    art: 'planner',
    tone: 'azure',
  },
];

// Строки без рисунка: коротко о том, где ещё есть твой код.
export const work = [
  {
    title: 'YouCreator',
    text: 'Платформа с ИИ-агентами. Был fullstack-разработчиком с января 2024 по июль 2026.',
    url: 'https://youcreator.ru',
    tone: 'ink',
  },
  {
    title: 'GEEXXY',
    text: 'Агентство, которое мы собрали с друзьями: сайты, боты, ИИ-агенты. Сайт агентства делал я.',
    url: 'https://geexxy-site-kappa.vercel.app',
    tone: 'cyan',
  },
  {
    title: 'Graphway',
    text: 'Образовательная игра для изучения математики.',
    url: 'https://graphway-game.ru',
    tone: 'deep',
  },
];

// Каждая строка растягивается на всю ширину: чем меньше слов, тем они крупнее.
export const stack = [
  ['TypeScript', 'Node.js', 'React'],
  ['NestJS', 'GraphQL', 'Prisma', 'PostgreSQL'],
  ['Python', 'PyTorch', 'scikit-learn'],
  ['Docker', 'Nginx', 'Linux', 'Tailscale'],
];

export const contact = {
  title: 'Написать мне',
  text: 'Telegram, @EvgeniyKasatkin',
  url: 'https://t.me/EvgeniyKasatkin',
};

// Публичные репозитории, которые не нужно показывать.
export const hidden = ['Kasatken', '-', 'interviewTask', 'SpeedTest'];
