import { useState } from 'react'
import { TYPE_WORDS, useText } from '../i18n.ts'
import { NEXT, type Next } from '../next.ts'
import { form, WISHES } from '../project.ts'
import { TYPES } from '../types.ts'
import { Back } from './Choose.tsx'

/** What will be taken apart next: the first in line, then a list by make for each type, and the ways to have a say in it. */
export function NextPage() {
  const { t, lang } = useText()
  const [find, setFind] = useState('')
  const words = find.toLowerCase().split(/\s+/).filter(Boolean)
  const found = NEXT.filter((n) => {
    const text = [n.make, n.code, ...Object.values(n.what), ...Object.values(n.cars)].join(' ').toLowerCase()
    return words.every((word) => text.includes(word))
  })
  const soon = found.filter((n) => n.soon)
  const rest = found.filter((n) => !n.soon)
  const row = (n: Next, title: string) => (
    <li key={n.code}>
      <b>{title}</b>
      <span>{n.what[lang]}</span>
      <span>{n.cars[lang]}</span>
    </li>
  )
  return (
    <section>
      <Back path={['next']} />
      <h1>{t('next')}</h1>
      <p>{t('nextOrder')}</p>
      <input className="queue-find" type="search" value={find} onChange={(e) => setFind(e.target.value)} placeholder={t('nextFind')} aria-label={t('nextFind')} />
      {soon.length > 0 && (
        <div className="queue">
          <h2>{t('nextSoon')}</h2>
          <ol>{soon.map((n) => row(n, `${n.make} ${n.code}`))}</ol>
        </div>
      )}
      {TYPES.map((type) => ({ type, list: rest.filter((n) => n.type === type) })).filter(({ list }) => list.length).map(({ type, list }) => (
        <div key={type} className="queue">
          <h2>{t(TYPE_WORDS[type].many)}</h2>
          <div className="makes">
            {[...new Set(list.map((n) => n.make))].map((make) => ({ make, own: list.filter((n) => n.make === make) })).map(({ make, own }) => (
              <details key={`${make} ${words.length > 0}`} open={words.length > 0}>
                <summary><b>{make}</b> <span>{own.map((n) => n.code).join(', ')}</span></summary>
                <ul>{own.map((n) => row(n, n.code))}</ul>
              </details>
            ))}
          </div>
        </div>
      ))}
      {found.length === 0 && <p>{t('nextNone')}</p>}
      <p className="queue-links">
        <a href={form('engine-request')} target="_blank" rel="noreferrer">{t('suggest')}</a>
        <a href={form('gearbox-request')} target="_blank" rel="noreferrer">{t('suggestGearbox')}</a>
        <a href={WISHES} target="_blank" rel="noreferrer">{t('wishes')}</a>
      </p>
    </section>
  )
}
