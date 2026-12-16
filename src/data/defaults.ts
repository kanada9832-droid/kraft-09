import type { EngineeringPin, MachineConfigState, SiteConfig } from '@/types/config';

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  brand: {
    name: 'KRAFT 09',
    tagline: 'Двухбойлерная эспрессо-машина ручной сборки',
    sku: 'KRF-09-DB-2026',
    canonicalUrl: 'https://kanada9832-droid.github.io/kraft-09/',
    currency: 'RUB',
  },
  pricing: {
    basePriceRub: 289000,
    baseWeightKg: 18.8,
    baseLeadDays: 18,
    engravingPriceRub: 0,
  },
  options: {
    body: [
      {
        id: 'brushed_alu',
        label: 'Шлифованный алюминий',
        shortLabel: 'Алюминий',
        spec: 'Анодированный сплав 6061-T6, направленный сатин',
        swatch: '#C9C7C1',
        priceDelta: 0,
        weightDelta: 0,
        leadDaysDelta: 0,
      },
      {
        id: 'matte_graphite',
        label: 'Матовый графит',
        shortLabel: 'Графит',
        spec: 'Порошковая микроструктура RAL 7021, 90 мкм',
        swatch: '#2A2B2E',
        priceDelta: 14000,
        weightDelta: 0.2,
        leadDaysDelta: 2,
      },
      {
        id: 'ceramic_ivory',
        label: 'Керамика айвори',
        shortLabel: 'Айвори',
        spec: 'Термостойкое керамическое покрытие Cerakote',
        swatch: '#EAE4D8',
        priceDelta: 18000,
        weightDelta: 0.3,
        leadDaysDelta: 3,
      },
    ],
    sidePanels: [
      {
        id: 'american_walnut',
        label: 'Американский орех',
        shortLabel: 'Орех',
        spec: 'Массив 13 мм, пропитка тунговым маслом',
        swatch: '#5C3A24',
        priceDelta: 0,
        weightDelta: 0.6,
        leadDaysDelta: 0,
      },
      {
        id: 'forged_carbon',
        label: 'Кованый карбон',
        shortLabel: 'Карбон',
        spec: 'Автоклавный композит, матовый защитный лак',
        swatch: '#232528',
        priceDelta: 24000,
        weightDelta: -0.4,
        leadDaysDelta: 4,
      },
      {
        id: 'thermo_ash',
        label: 'Термоясень',
        shortLabel: 'Термоясень',
        spec: 'Термомодификация 210 °C, стабильная геометрия',
        swatch: '#7A583B',
        priceDelta: 9000,
        weightDelta: 0.5,
        leadDaysDelta: 2,
      },
    ],
    hardware: [
      {
        id: 'matte_brass',
        label: 'Матовая латунь',
        shortLabel: 'Латунь',
        spec: 'Точёная латунь CW510L, пескоструйная патина',
        swatch: '#B89B5E',
        priceDelta: 12000,
        weightDelta: 0.4,
        leadDaysDelta: 2,
      },
      {
        id: 'stainless_steel',
        label: 'Нержавеющая сталь',
        shortLabel: 'Сталь AISI 316',
        spec: 'Пищевая сталь AISI 316, ручная сатинировка',
        swatch: '#C8CCCF',
        priceDelta: 0,
        weightDelta: 0,
        leadDaysDelta: 0,
      },
      {
        id: 'black_titanium',
        label: 'Чёрный титан',
        shortLabel: 'Чёрный титан',
        spec: 'Вакуумное PVD-напыление DLC, 2400 HV',
        swatch: '#1F2024',
        priceDelta: 19000,
        weightDelta: 0.1,
        leadDaysDelta: 4,
      },
    ],
  },
  contacts: {
    telegramHandle: '@kraft09_atelier',
    telegramUrl: 'https://t.me/kraft09_atelier',
    whatsappDisplay: '+7 (495) 842-09-09',
    whatsappUrl: 'https://wa.me/74958420909',
    phoneDisplay: '+7 (495) 842-09-09',
    phoneHref: 'tel:+74958420909',
    email: 'orders@kraft09-espresso.ru',
    city: 'Москва, дизайн-завод «Кристалл», цех 4Б',
  },
  legal: {
    companyName: 'ООО «Крафт Инжиниринг» (демо-реквизиты)',
    inn: '7709482150',
    ogrn: '1247700394812',
    kpp: '770901001',
    address: '111033, г. Москва, ул. Самокатная, д. 4, стр. 9, цех 4Б',
    privacyEmail: 'privacy@kraft09-espresso.ru',
    policyUpdated: '16.12.2026',
  },
  integrations: {
    webhookUrl: '',
    telegramProxyUrl: '',
    yandexMetrikaId: '',
  },
};

export const DEFAULT_MACHINE_STATE: MachineConfigState = {
  body: 'brushed_alu',
  sidePanel: 'american_walnut',
  hardware: 'matte_brass',
  engraving: 'KRAFT 09',
};

// Coordinates are in Three.js Y-up space matching exploded node positions
export const ENGINEERING_PINS: EngineeringPin[] = [
  {
    id: 'cnc-chassis',
    code: '01',
    title: 'Фрезерованный корпус и накладки',
    metric: '±0,05 мм ЧПУ',
    summary: 'Силовая рама из алюминия 6061-T6 толщиной 4 мм с жёсткой геометрией стыков.',
    detail:
      'Съёмные боковые панели фиксируются на скрытых направляющих с технологическим зазором 1,5 мм. Полный доступ к бойлерам и помпе занимает меньше 2 минут.',
    position: [-0.26, 0.24, 0.04],
  },
  {
    id: 'dual-boiler-pid',
    code: '02',
    title: 'Двойной бойлер и PID-контроллер',
    metric: '±0,1 °C PID',
    summary: 'Независимый кофейный бойлер 0,8 л и медный паровой бойлер 1,4 л.',
    detail:
      'Датчик PT1000 опрашивает воду 20 раз в секунду, а твердотельное реле удерживает 93,2 °C даже на серии из 12 эспрессо подряд без температурной просадки.',
    position: [0.06, 0.34, -0.05],
  },
  {
    id: 'rotary-pump',
    code: '03',
    title: 'Тихая роторная помпа',
    metric: '42 дБ · 9 бар',
    summary: 'Бесщёточный привод и латунная головка Fluid-o-Tech на виброопорах.',
    detail:
      'Выходит на стабильные 9,0 бар за 1,8 секунды с плавным предсмачиванием. Уровень шума 42 дБ на расстоянии 1 м сопоставим с тихой кухней утром.',
    position: [0.11, 0.092, -0.115],
  },
  {
    id: 'saturated-group',
    code: '04',
    title: 'Термостабильная группа 58 мм',
    metric: '9,0 бар OPV',
    summary: 'Массивная группа E61-класса с прямой подачей и ручным паддлом пролива.',
    detail:
      'Масса узла 3,1 кг сглаживает скачки температуры при смене корзины. Совместима со всеми коммерческими корзинами VST, IMS и бездонными холдерами 58 мм.',
    position: [0.0, 0.16, 0.20],
  },
  {
    id: 'power-thermal',
    code: '05',
    title: 'Энергоблок и подогрев чашек',
    metric: '1,8 кВт · 6 мин',
    summary: 'Быстрый выход на рабочий режим от обычной бытовой розетки 220 В.',
    detail:
      'Умное распределение мощности между ТЭНами укладывает пиковую нагрузку в 1,8 кВт, а верхняя перфорированная дека пассивно прогревает посуду до 48 °C.',
    position: [0.0, 0.45, -0.03],
  },
];

export interface PidDataPoint {
  sec: number;
  kraft: number;
  hx: number;
  shot?: string;
}

export const PID_CHART_DATA: PidDataPoint[] = [
  { sec: 0, kraft: 93.2, hx: 95.8, shot: 'Пролив #1' },
  { sec: 10, kraft: 93.24, hx: 94.1 },
  { sec: 20, kraft: 93.16, hx: 92.2 },
  { sec: 28, kraft: 93.18, hx: 91.3 },
  { sec: 40, kraft: 93.21, hx: 92.6 },
  { sec: 50, kraft: 93.2, hx: 94.4, shot: 'Пролив #2' },
  { sec: 60, kraft: 93.15, hx: 92.7 },
  { sec: 70, kraft: 93.12, hx: 90.9 },
  { sec: 78, kraft: 93.19, hx: 91.4 },
  { sec: 90, kraft: 93.22, hx: 93.1 },
  { sec: 100, kraft: 93.21, hx: 94.7, shot: 'Пролив #3' },
  { sec: 110, kraft: 93.16, hx: 92.3 },
  { sec: 120, kraft: 93.14, hx: 90.8 },
  { sec: 130, kraft: 93.2, hx: 91.9 },
];

export const ENGINEERING_SPECS = [
  { param: 'Допуск ЧПУ-обработки рамы', value: '±0,05 мм', note: 'Алюминий 6061-T6, 5-осевая фрезеровка' },
  { param: 'PID-термостабильность', value: '±0,1 °C', note: 'Датчик PT1000, шаг регулировки 0,1 °C' },
  { param: 'Рабочее давление экстракции', value: '9,0 бар', note: 'Калибровка OPV на стенде, диапазон 6–11 бар' },
  { param: 'Шум роторной помпы', value: '42 дБ', note: 'Замер на дистанции 1 м в жилом помещении' },
  { param: 'Потребляемая мощность', value: '1,8 кВт', note: 'Бытовая сеть 220–240 В / 50 Гц, 10 А' },
  { param: 'Бойлеры (кофе + пар)', value: '0,8 л + 1,4 л', note: 'AISI 316L + медь Cu-DHP с теплоизоляцией' },
  { param: 'Время прогрева до 93,2 °C', value: '6 мин', note: 'Полный тепловой баланс группы и холдера' },
  { param: 'Габариты (Ш × Г × В)', value: '296 × 370 × 348 мм', note: 'Помещается под стандартный верхний шкаф' },
];

export const USE_CASE_COMPARISON = [
  {
    criterion: 'Нагрузка в день',
    home: '2–12 чашек, быстрый утренний старт за 6 минут',
    cafe: 'До 80 чашек в смену: микро-кофейни, шоурумы, офисы',
  },
  {
    criterion: 'Подключение воды',
    home: 'Встроенный бак 2,5 л с датчиком уровня и фильтром',
    cafe: 'Переключение на магистраль 3/8" и дренаж без разбора',
  },
  {
    criterion: 'Акустика',
    home: '42 дБ — тише обычной кофемолки и чайника',
    cafe: 'Не перебивает разговор у барной стойки',
  },
  {
    criterion: 'Оснастка 58 мм',
    home: 'В комплекте прецизионная корзина 18 г и темпер',
    cafe: 'Полная совместимость с VST, IMS и коммерческим инвентарём',
  },
  {
    criterion: 'Обслуживание',
    home: 'Боковые панели снимаются за 60 секунд для ревизии',
    cafe: 'Регламент ТО раз в 6 месяцев, склад запчастей в Москве',
  },
];

export const PRODUCTION_STAGES = [
  {
    step: '01',
    title: 'Фрезеровка и подгонка корпуса',
    duration: 'Дни 1–8',
    description:
      'Раскрой силовой рамы с допуском ±0,05 мм, нанесение выбранного покрытия и ручная подгонка боковых панелей из массива или карбона.',
  },
  {
    step: '02',
    title: 'Калибровка давления и PID',
    duration: 'Дни 9–13',
    description:
      'Настройка клапана OPV ровно на 9,0 бар, калибровка PT1000 по эталонному термометру и выверка температурного смещения группы.',
  },
  {
    step: '03',
    title: 'Прогон 50 циклов под нагрузкой',
    duration: 'Дни 14–16',
    description:
      'Стендовые испытания: 50 полных проливов эспрессо и 30 циклов взбивания пара с контролем герметичности всех латунных соединений.',
  },
  {
    step: '04',
    title: 'Паспорт номера и гарантия 5 лет',
    duration: 'Дни 17–21',
    description:
      'Лазерная гравировка персонального шильдика, вложение карты замеров с подписью сборщика, упаковка в фанерный кофр и гарантия 5 лет.',
  },
];
