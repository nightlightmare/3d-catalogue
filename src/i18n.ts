import { createContext, useContext } from 'react'
import type { Lang, Text } from './catalogue.ts'
import type { EntryType } from './types.ts'

const words = {
  title: ['3D‑каталог', '3D catalogue'],
  what: ['Что смотрим?', 'What are we looking at?'],
  vehicle: ['Машина', 'Vehicle'],
  engine: ['Двигатель', 'Engine'],
  gearbox: ['Коробка передач', 'Gearbox'],
  body: ['Кузов', 'Body'],
  chassis: ['Ходовая часть', 'Chassis'],
  whole: ['Вся машина', 'The whole car'],
  ownPage: ['Открыть отдельно: {name}', 'Open on its own: {name}'],
  make: ['Марка', 'Make'],
  model: ['Модель', 'Model'],
  year: ['Год', 'Year'],
  version: ['Машина и год', 'Car and year'],
  last: ['Продолжить', 'Continue'],
  back: ['Назад', 'Back'],
  lost: ['Такой страницы нет', 'There is no such page'],
  toStart: ['К началу', 'To the start'],
  noVehicle: ['Машины целиком в 3D пока нет. Вот что есть:', 'The whole car is not in 3D yet. Here is what there is:'],
  byPart: ['Целиком или по частям:', 'As a whole or by its parts:'],
  draft: ['Черновик: в 3D {n} из {all}', 'Draft: {n} of {all} in 3D'],
  loading: ['Загружаю модель…', 'Loading the model…'],
  noModel: ['3D‑модели пока нет, но в списке деталей уже есть то, что известно.', 'There is no 3D model yet, but the list of parts already shows what is known.'],
  failed: ['Модель не загрузилась. Обновите страницу.', 'The model did not load. Reload the page.'],
  parts: ['Детали', 'Parts'],
  search: ['Название или номер', 'Name or number'],
  nothing: ['Ничего не нашлось', 'Nothing found'],
  showAll: ['Показать и те, которых ещё нет в 3D', 'Also show parts not yet in 3D'],
  notModelled: ['ещё нет в 3D', 'not yet in 3D'],
  explode: ['Разнести', 'Explode'],
  takeOff: ['Снять слой', 'Take off a layer'],
  putBack: ['Вернуть слой', 'Put a layer back'],
  nextLayer: ['Следующий слой', 'Next layer'],
  allOff: ['Все слои сняты', 'All layers are off'],
  reset: ['Сбросить', 'Reset'],
  close: ['Закрыть', 'Close'],
  hide: ['Скрыть', 'Hide'],
  isolate: ['Только эта', 'Only this'],
  unisolate: ['Показать все', 'Show all'],
  hidden: ['Скрыто', 'Hidden'],
  bring: ['Вернуть скрытые', 'Bring back hidden'],
  unit: ['Узел', 'Unit'],
  purpose: ['Для чего', 'Purpose'],
  qty: ['Количество', 'Count'],
  pcs: ['шт.', 'pcs'],
  number: ['Номер запчасти', 'Part number'],
  torque: ['Момент затяжки', 'Torque'],
  source: ['Источник', 'Source'],
  shape: ['Форма', 'Shape'],
  shapeNote: ['по чертежу, размеры примерные', 'after the drawing, sizes are estimates'],
  shapePhoto: ['по фото, размеры примерные', 'after a photo, sizes are estimates'],
  shapeGuess: ['чертежа нет, форма приблизительная', 'no drawing, the shape is approximate'],
  shapeSizes: ['по чертежу и размерам из руководства', 'after the drawing and the sizes of the manual'],
  noData: ['нет данных', 'no data'],
  notProven: ['для {year} не подтверждено', 'not proven for {year}'],
  listed: ['есть в списке этого исполнения', 'on the list of this version'],
  inList: ['в каталоге {dates}', 'in the catalogue {dates}'],
  conflict: ['в руководстве расходится', 'the manual contradicts itself'],
  otherEngine: ['от {from}, для этого двигателя не подтверждено', 'from {from}, not confirmed for this engine'],
  otherGearbox: ['от {from}, для этой коробки не подтверждено', 'from {from}, not confirmed for this gearbox'],
  otherBody: ['от {from}, для этого кузова не подтверждено', 'from {from}, not confirmed for this body'],
  otherChassis: ['от {from}, для этой ходовой не подтверждено', 'from {from}, not confirmed for this chassis'],
  view: ['Вид', 'View'],
  iso: ['3/4', '3/4'],
  front: ['Спереди', 'Front'],
  left: ['Слева', 'Left'],
  right: ['Справа', 'Right'],
  rear: ['Сзади', 'Rear'],
  top: ['Сверху', 'Top'],
  noEngine: ['Нет моего двигателя', 'My engine is not here'],
  noGearbox: ['Нет моей коробки', 'My gearbox is not here'],
  noCar: ['Нет моей машины', 'My car is not here'],
  wrongData: ['Сообщить об ошибке в данных', 'Report wrong data'],
  bug: ['Сообщить об ошибке', 'Report a bug'],
  next: ['Что будет дальше', 'What comes next'],
  nextOrder: [
    'Сначала разберём первые три. Дальше ходовые моторы и коробки каждой марки: какие брать раньше, решают заявки и голоса.',
    'The first three are taken apart first. Then come the common engines and gearboxes of each make: requests and votes decide which goes earlier.',
  ],
  nextSoon: ['На очереди', 'First in line'],
  nextFind: ['Марка, код или машина', 'Make, code or car'],
  nextNone: ['В списке этого нет. Предложите, и мы добавим.', 'Not on the list. Suggest it and we will add it.'],
  suggest: ['Предложить двигатель', 'Suggest an engine'],
  suggestGearbox: ['Предложить коробку', 'Suggest a gearbox'],
  wishes: ['Заявки и голоса', 'Requests and votes'],
  engines: ['Двигатели', 'Engines'],
  gearboxes: ['Коробки передач', 'Gearboxes'],
  bodies: ['Кузова', 'Bodies'],
  chassisMany: ['Ходовая часть', 'Chassis'],
  support: ['Поддержать проект', 'Support the project'],
  supportWhy: [
    'Каталог бесплатный, без рекламы и регистрации. Если он вам помог, можно сказать спасибо переводом. Это благодарность, а не заказ: на очередь двигателей и машин перевод не влияет.',
    'The catalogue is free, without ads or accounts. If it helped you, you can say thanks with a transfer. It is thanks and not an order: it does not change the queue of engines and vehicles.',
  ],
  supportNetwork: [
    'Сеть в вашем кошельке должна совпадать с сетью над адресом, иначе перевод пропадёт. Перед отправкой сверьте первые и последние знаки адреса.',
    'The network in your wallet must be the one named over the address, otherwise the transfer is lost. Compare the first and the last characters of the address before you send.',
  ],
  copy: ['Скопировать адрес', 'Copy the address'],
  copied: ['Скопировано', 'Copied'],
  disclaimer: [
    'Неофициальный проект, с производителями не связан. Прежде чем затягивать болт, сверьте момент с руководством для своей машины.',
    'An unofficial project, not connected with the manufacturers. Check a torque against the manual for your car before you tighten a bolt.',
  ],
  licences: ['Код: MIT. Модели и данные: CC BY-SA 4.0. Товарные знаки принадлежат их владельцам.', 'Code: MIT. Models and data: CC BY-SA 4.0. Trade marks belong to their owners.'],
  help: ['Тяните, чтобы повернуть. Нажмите на деталь, чтобы узнать о ней.', 'Drag to turn. Tap a part to learn about it.'],
} satisfies Record<string, [string, string]>

export type Word = keyof typeof words

/** The only texts that depend on the type of an entry. */
export const TYPE_WORDS: Record<EntryType, Record<'title' | 'many' | 'other', Word>> = {
  engine: { title: 'engine', many: 'engines', other: 'otherEngine' },
  gearbox: { title: 'gearbox', many: 'gearboxes', other: 'otherGearbox' },
  body: { title: 'body', many: 'bodies', other: 'otherBody' },
  chassis: { title: 'chassis', many: 'chassisMany', other: 'otherChassis' },
}

/** Terms that stand in the data in one language only. */
const terms: [string, string][] = [
  ['Болт, в три приёма', 'Bolt, in three steps'], ['Болт кронштейна жгута', 'Harness bracket bolt'], ['Полый болт', 'Eye bolt'], ['Болт датчика', 'Sensor bolt'], ['Болты со стороны коробки', 'Bolts on the side of the gearbox'], ['Фильтр: 3/4 оборота после касания кольца', 'Filter: 3/4 turn after the ring touches'], ['Болт жгута', 'Harness bolt'], ['Болт опоры', 'Mounting bolt'], ['Накидная гайка', 'Flare nut'], ['Контргайка', 'Lock nut'],
  ['Болт', 'Bolt'], ['Гайка', 'Nut'], ['Датчик', 'Sensor'], ['Клапан', 'Valve'], ['Пробка', 'Plug'], ['Свеча', 'Spark plug'],
  ['крайние шейки', 'outer journals'], ['средние шейки', 'middle journals'], ['у кронштейна масляного фильтра', 'at the oil filter bracket'], ['у компрессора', 'at the compressor'], ['двойной кондиционер', 'dual air conditioner'], ['одинарный кондиционер', 'single air conditioner'], ['метка', 'MARK'], ['кВт', 'kW'],
  ['последние два знака — код цвета', 'last two characters by colour'], ['узел в сборе', 'whole assembly'],
  ['с отверстиями под расширители и омыватели', 'with holes for flares and washers'], ['с отверстиями под датчики и расширители', 'with holes for sensors and flares'], ['с отверстиями под расширители', 'with holes for flares'], ['без отверстий', 'without holes'], ['с отверстием под буксирную петлю', 'with hole for the tow hook'],
  ['без повторителя поворота', 'without turn signal'], ['с повторителем поворота', 'with turn signal'], ['с обогревом, водоотталкивающее', 'heated, water-repellent'], ['с обогревом', 'heated'], ['с арабской надписью', 'with Arabic lettering'],
  ['без преднатяжителя', 'without pretensioner'], ['с преднатяжителем', 'with pretensioner'], ['без фиксатора', 'without lock'], ['с фиксатором', 'with lock'], ['без воздуховода', 'without air outlet'], ['с воздуховодом', 'with air outlet'],
  ['с зеркалом и лампой', 'with mirror and lamp'], ['с зеркалом', 'with mirror'], ['с экраном', 'with monitor'], ['с датчиком', 'with sensor'], ['с часами', 'with clock'], ['с накладкой', 'with garnish'], ['на клипсах', 'on clips'], ['на клею', 'glued'],
  ['серебристая эмблема', 'silver badge'], ['золотистая эмблема', 'gold badge'], ['галоген', 'halogen'], ['ксенон', 'xenon'], ['кожа', 'leather'], ['ткань', 'fabric'], ['гладкая крыша', 'plain roof'], ['рейлинги', 'roof rails'], ['люк', 'sunroof'],
  ['цвет', 'colour'], ['чёрный', 'black'], ['светло-бежевый', 'light beige'], ['бежевый', 'beige'], ['белый', 'white'], ['серебристый', 'silver'], ['хром', 'chrome'], ['тёмно-серый', 'dark grey'], ['светло-серый', 'light grey'], ['серый', 'grey'], ['тёмно-синий', 'dark blue'], ['зелёный', 'green'], ['тонированное', 'tinted'], ['дюймов', 'inch'],
  ['передняя стойка', 'front pillar'], ['средняя стойка', 'centre pillar'], ['заднее крыло', 'rear wing'], ['порог', 'sill'], ['усилитель', 'reinforcement'], ['угол', 'corner'], ['под петлю', 'hinge'], ['наружная', 'outer'], ['внутренняя', 'inner'], ['верхняя', 'upper'], ['нижняя', 'lower'], ['передняя', 'front'], ['по центру', 'centre'], ['сбоку', 'side'],
  ['к переднему тормозу', 'front brake'], ['магистраль', 'main line'], ['от конденсатора', 'condenser side'], ['к испарителю', 'evaporator side'],
  ['диск', 'rim'], ['шина', 'tyre'], ['клипса', 'clip'], ['жёлтая', 'amber'], ['Вт', 'W'], ['В', 'V'],
  ['в сборе с осью', 'assembly'], ['в сборе с поршнем', 'with the piston'], ['в сборе с шатуном', 'with the rod'], ['в сборе с головкой', 'with the head'], ['в сборе с блоком', 'with the block'], ['подбирается по толщине', 'chosen by thickness'], ['цилиндр', 'cylinder'], ['шарик', 'ball'], ['болт', 'bolt'], ['шайба', 'washer'], ['прокладка', 'gasket'], ['гайка', 'nut'], ['пробка', 'plug'], ['плунжер', 'plunger'], ['винт', 'screw'], ['пружина', 'spring'], ['комплект', 'set'],
  ['правая', 'right'], ['левая', 'left'], ['впуск', 'intake'], ['выпуск', 'exhaust'], ['увеличенный', 'oversize'], ['стандарт', 'STD'], ['ремонтный +', 'O/SIZE '],
  ['щуп', 'gauge'], ['трубка', 'tube'], ['мм', 'mm'],
]

export function translate(lang: Lang, word: Word, values: Record<string, string | number> = {}): string {
  const text = words[word][lang === 'ru' ? 0 : 1]!
  return text.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''))
}

export function term(lang: Lang, text: string | Text): string {
  if (typeof text !== 'string') return text[lang]
  let out = text
  for (const [ru, en] of terms) {
    const [from, to] = lang === 'ru' ? [en, ru] : [ru, en]
    out = out.replace(new RegExp(`(^|[^\\p{L}])${from.replace(/[/+]/g, '\\$&')}(?![\\p{L}])`, 'gu'), `$1${to}`)
  }
  return lang === 'ru' ? out.replace(/(\d)\.(\d)/g, '$1,$2') : out.replace(/(\d),(\d)/g, '$1.$2').replace(' и ', ' and ')
}

export const unitText = (lang: Lang, value: string, unit: string): string =>
  lang === 'ru' ? `${value} Н·м` : `${value.replace(/(\d),(\d)/g, '$1.$2')} ${unit}`

export const LangContext = createContext<Lang>('ru')
export const useText = (): { lang: Lang; t: (word: Word, values?: Record<string, string | number>) => string } => {
  const lang = useContext(LangContext)
  return { lang, t: (word, values) => translate(lang, word, values) }
}
