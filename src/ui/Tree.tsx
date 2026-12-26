import { useMemo, useState } from 'react'
import type { Named } from '../catalogue.ts'
import { useText } from '../i18n.ts'
import { search } from '../search.ts'
import type { Item } from '../subject.ts'

export function Tree({ parts, layers, modelled, hidden, selected, folded, onSelect }: {
  parts: Item[]
  layers: Named[]
  modelled: ReadonlySet<string>
  hidden: ReadonlySet<string>
  selected: string | null
  /** A long list starts with its layers closed. */
  folded: boolean
  onSelect: (part: Item) => void
}) {
  const { t, lang } = useText()
  const [query, setQuery] = useState('')
  const [all, setAll] = useState(false)
  // Without a model there is nothing to choose between: the list shows everything.
  const none = !modelled.size
  const draft = !none && parts.some((p) => !modelled.has(p.key))
  const found = useMemo(() => search(parts, query).filter((p) => all || none || modelled.has(p.key)), [parts, query, all, none, modelled])
  return (
    <div className="tree">
      <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('search')} aria-label={t('search')} />
      <div className="scroll">
        {layers.map((layer) => {
          const own = found.filter((p) => p.layer === layer.id)
          if (!own.length) return null
          return (
            <details key={`${layer.id}${query ? ' found' : ''}`} open={!folded || query !== ''}>
              <summary>{layer.name[lang]}</summary>
              <ul>
                {own.map((p) => (
                  <li key={p.key}>
                    <button
                      className={modelled.has(p.key) ? undefined : 'absent'}
                      aria-current={p.key === selected || undefined}
                      title={modelled.has(p.key) ? undefined : t('notModelled')}
                      onClick={() => onSelect(p)}
                    >
                      <span className={hidden.has(p.key) ? 'gone' : undefined}>{p.name[lang]}</span>
                      {p.qty !== null && p.qty > 1 && <i>× {p.qty}</i>}
                    </button>
                  </li>
                ))}
              </ul>
            </details>
          )
        })}
        {!found.length && <p className="none">{t('nothing')}</p>}
      </div>
      {draft && (
        <label className="all">
          <input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} /> {t('showAll')}
        </label>
      )}
    </div>
  )
}
