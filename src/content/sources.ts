export const sources = {
  oha: [
    'Oral History Association',
    'Подготовка, открытые вопросы, паузы и информированное согласие',
    'https://oralhistory.org/best-practices/',
  ],
  ethics: [
    'Oral History Association',
    'Обязанности интервьюера, доступ и право отказаться',
    'https://oralhistory.org/oha-statement-on-ethics/',
  ],
  family: [
    'Библиотека Конгресса США',
    'Как сохранять семейные истории',
    'https://blogs.loc.gov/families/2020/09/preserving-family-stories/',
  ],
  young: [
    'Библиотека Конгресса США',
    'Устная история в семейных проектах с детьми',
    'https://guides.loc.gov/family-history-for-kids/interviews',
  ],
  children: [
    'ЮНИСЕФ',
    'Участие ребёнка, согласие опекуна, достоинство и приватность',
    'https://www.unicef.org/eca/media/ethical-guidelines',
  ],
  shoot: [
    'Videomaker',
    'Документальное интервью и работа с героем',
    'https://www.videomaker.com/article/c18/14239-documentary-interview-tips/',
  ],
  axis: [
    'Learn About Film',
    'Ось 180° и направление взгляда в интервью',
    'https://learnaboutfilm.com/film-language/sequence/180-degree-rule/',
  ],
  light: [
    'Videomaker',
    'Рисующий, заполняющий и контровой свет для интервью',
    'https://www.videomaker.com/article/c13/14521-lighting-interviews/',
  ],
  flicker: [
    'Nikon · руководство Z 50',
    'Примеры выдержек для искусственного освещения 50 и 60 Гц',
    'https://onlinemanual.nikonimglib.com/z50/en/09_menu_guide_04_15.html',
  ],
  spec: [
    'Apple · iPhone 17 Pro Max',
    'Разрешения и частоты записи видео',
    'https://support.apple.com/en-us/125091',
  ],
  video: [
    'Apple · руководство iPhone',
    'Запись видео в приложении «Камера»',
    'https://support.apple.com/ru-ru/guide/iphone/iph61f49e4bb/ios',
  ],
  apple: [
    'Apple · руководство iPhone',
    'Автовыбор частоты, HDR и фиксация параметров',
    'https://support.apple.com/ru-ru/guide/iphone/iphc1827d32f/ios',
  ],
  shutter: [
    'Apple · Final Cut Camera',
    'Ручная выдержка, ISO, баланс белого',
    'https://support.apple.com/ru-ru/guide/final-cut-camera/deve37e999e1/ios',
  ],
  prores: [
    'Apple · ProRes на iPhone',
    'Ограничения, свободное место и внешняя запись',
    'https://support.apple.com/ru-ru/109041',
  ],
  sound: [
    'Learn About Film',
    'Звуковой фон и разборчивая речь',
    'https://learnaboutfilm.com/making-a-film/film-sound-basics/',
  ],
  lav: [
    'RØDE',
    'Как расположить петличку и провести кабель',
    'https://rode.com/en-gb/about/news-info/how-to-use-a-lavalier-mic',
  ],
  voices: [
    'RØDE',
    'Запись голосов в интервью',
    'https://rode.com/en-ee/about/news-info/how-to-record-better-interview-audio',
  ],
  levels: [
    'RØDE',
    'Настройка усиления и запас до перегрузки',
    'https://help.rode.com/hc/en-us/articles/12966417339919-Techniques-for-Gaining-Stage-Your-Microphone-During-Recording',
  ],
  training: [
    'Blackmagic Design',
    'Официальные уроки и рабочие тетради DaVinci Resolve',
    'https://www.blackmagicdesign.com/products/davinciresolve/training/',
  ],
  edit: [
    'Blackmagic Design · Edit',
    'Редактирование и работа с несколькими камерами',
    'https://www.blackmagicdesign.com/products/davinciresolve/edit',
  ],
  fairlight: [
    'Blackmagic Design · Fairlight',
    'Монтаж речи и сведение звука',
    'https://www.blackmagicdesign.com/products/davinciresolve/fairlight',
  ],
  oralArchive: [
    'Oral History Association',
    'Как хранить интервью и описание условий доступа',
    'https://oralhistory.org/archives-principles-and-best-practices-complete-manual/',
  ],
  preserve: [
    'NDSA',
    'Уровни цифровой сохранности',
    'https://www.ndsa.org/publications/levels-of-digital-preservation/',
  ],
  integrity: [
    'Digital Preservation Coalition',
    'Проверка целостности и контрольные суммы',
    'https://www.dpconline.org/handbook/technical-solutions-and-tools/fixity-and-checksums',
  ],
  copies: [
    'CISA',
    'Варианты резервного копирования данных и принцип 3-2-1, PDF',
    'https://www.cisa.gov/sites/default/files/publications/data_backup_options.pdf',
  ],
} as const
export type Source = keyof typeof sources
