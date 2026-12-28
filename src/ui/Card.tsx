import { unitsOf, type Entry, type Part } from '../catalogue.ts'
import { term, TYPE_WORDS, unitText, useText } from '../i18n.ts'
import { form } from '../project.ts'
import { entrySteps, link } from '../route.ts'

/** What the card says of the shape, by what it was made from. */
const SHAPES = { drawing: 'shapeNote', 'drawing+sizes': 'shapeSizes', photo: 'shapePhoto', none: 'shapeGuess' } as const

/** One card for all copies of a part: always the same fields in the same order (SPEC §5). */
export function Card({ part, entry, by, numbersBy, own, modelled, isolated, onHide, onIsolate, onClose }: {
  part: Part
  entry: Entry
  /** Whose sources the card names: `entry`, or the one it stands on (ADR 0007). */
  by: Entry
  /** The same for the part numbers. */
  numbersBy: Entry
  /** On the page of a vehicle: the way to the entry the part belongs to. */
  own: boolean
  modelled: boolean
  isolated: boolean
  onHide: () => void
  onIsolate: () => void
  onClose: () => void
}) {
  const { t, lang } = useText()
  const nothing = <span className="none">{t('noData')}</span>
  const year = entry.version.year ?? entry.version[lang]
  const conflict = part.torque.some((x) => x.status === 'conflict')
  const named = (of: Entry, sources: string[]): (string | undefined)[] => sources.map((s) => of.sources[s]?.[lang])
  const from = [...new Set([
    ...named(by, part.torque.map((x) => x.source)), ...named(numbersBy, (part.partNumber ?? []).map((x) => x.source)), ...named(by, part.shape.basis === 'none' ? [] : [part.shape.source]),
  ])]
  const dates = (d: string): string => {
    const [a, b] = d.replaceAll('-', '‑').split('..')
    return b ? `${a} – ${b}` : `${a} –`
  }
  return (
    <article className="card" data-testid="card" aria-label={part.name[lang]}>
      <header>
        <h2>{part.name[lang]}</h2>
        <button className="icon" onClick={onClose} aria-label={t('close')}>✕</button>
      </header>
      {modelled ? (
        <div className="actions">
          <button onClick={onIsolate} aria-pressed={isolated}>{t(isolated ? 'unisolate' : 'isolate')}</button>
          <button onClick={onHide}>{t('hide')}</button>
        </div>
      ) : (
        <p className="tag">{t('notModelled')}</p>
      )}
      {own && (
        <p className="own">
          <a href={link(...entrySteps(entry))}>{t('ownPage', { name: entry.name[lang] })}</a>
        </p>
      )}
      <dl>
        <dt>{t('unit')}</dt>
        <dd>{unitsOf(entry.type).find((u) => u.id === part.unit)?.name[lang]}</dd>
        <dt>{t('purpose')}</dt>
        <dd>{part.purpose ? part.purpose[lang] : nothing}</dd>
        <dt>{t('qty')}</dt>
        <dd>{part.qty === null ? nothing : `${part.qty} ${t('pcs')}`}</dd>
        <dt>{t('number')}</dt>
        <dd>
          {part.partNumber
            ? part.partNumber.map((n) => (
                <div key={n.value} className={n.status}>
                  <code>{n.value}</code> {n.for && <span>{term(lang, n.for)}</span>}
                  {n.status === 'related' && (
                    <small>
                      {n.from ? t(TYPE_WORDS[entry.type].other, { from: n.from }) : t('notProven', { year })}
                      {n.dates && `, ${t('inList', { dates: dates(n.dates) })}`}
                      {n.listed && `, ${t('listed')}`}
                    </small>
                  )}
                </div>
              ))
            : nothing}
        </dd>
        <dt>{t('torque')}</dt>
        <dd>
          {part.torque.length
            ? part.torque.map((x) => (
                <div key={`${x.value}${x.source}${x.for && term(lang, x.for)}`} className={x.status}>
                  <b>{unitText(lang, x.value, x.unit)}</b> {x.for && <span>{term(lang, x.for)}</span>}
                  {x.note && <small className="warn">{term(lang, x.note)}</small>}
                  {x.status === 'conflict' && <small>{by.sources[x.source]?.[lang]}</small>}
                  {x.status === 'related' && <small>{t(TYPE_WORDS[entry.type].other, { from: x.from ?? '' })}</small>}
                </div>
              ))
            : nothing}
          {conflict && <small className="warn">{t('conflict')}</small>}
        </dd>
        <dt>{t('shape')}</dt>
        <dd>{t(SHAPES[part.shape.basis])}</dd>
        <dt>{t('source')}</dt>
        <dd>{from.length ? from.map((s) => <div key={s}>{s}</div>) : nothing}</dd>
      </dl>
      <p className="own">
        <a href={form('wrong-data', { part: part.name.en, entry: entry.id })} target="_blank" rel="noreferrer">{t('wrongData')}</a>
      </p>
    </article>
  )
}
