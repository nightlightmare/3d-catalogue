import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useText } from '../i18n.ts'
import { loadItems, type Item, type Subject } from '../subject.ts'
import { disassembly } from '../viewer/motion.ts'
import type { View } from '../contract.ts'
import { Stage, type Look } from '../viewer/stage.ts'
import { Card } from './Card.tsx'
import { Tree } from './Tree.tsx'

const START: Look = { explode: 0, layersOff: 0, hidden: new Set(), isolated: null, selected: null, ghost: false }
const MESSAGES = { loading: 'loading', absent: 'noModel', failed: 'failed' } as const
const VIEWS: View[] = ['iso', 'front', 'left', 'right', 'rear', 'top']

export function ModelPage({ subject, up, switchLang }: { subject: Subject; up: string; switchLang: ReactNode }) {
  const { t, lang } = useText()
  const { layers } = subject
  const host = useRef<HTMLDivElement>(null)
  const stage = useRef<Stage | null>(null)
  const [parts, setParts] = useState<Item[]>([])
  const [modelled, setModelled] = useState<ReadonlySet<string>>(new Set())
  const [state, setState] = useState<'loading' | 'ready' | 'absent' | 'failed'>('loading')
  const [look, setLook] = useState<Look>(START)
  const [listOpen, setListOpen] = useState(false)
  const change = (part: Partial<Look>): void => setLook((l) => ({ ...l, ...part }))

  useEffect(() => {
    let gone = false
    // Without a model there is nothing to turn yet, but the list and the cards say what is known.
    const own = subject.pieces.some((p) => p.files.length)
      ? new Stage(host.current!, (hit) =>
          setLook((l) => (hit ? { ...l, selected: hit, ghost: false } : { ...l, selected: null, ghost: false })),
        )
      : null
    stage.current = own
    if (import.meta.env.DEV || new URLSearchParams(location.search).has('test')) Object.assign(window, { stage: own })
    void (async () => {
      try {
        const { items: list, steps } = await loadItems(subject)
        const places = disassembly(list.map(({ key, layer, step }) => ({ kind: key, layer, step })), layers)
        const kinds = own
          ? await own.load(subject.pieces.flatMap(({ files, prefix, place }, i) => files.map(({ url, without }) => ({
              url, prefix, at: place?.at, pitch: place?.pitch, place: (kind: string, step?: number) => (without.has(kind) ? null : places(prefix + kind, steps[i]!(kind, step))),
            }))), subject.whole)
          : []
        if (gone) return
        setParts(list)
        setModelled(new Set(kinds))
        setState(own ? 'ready' : 'absent')
      } catch (error) {
        console.error(error)
        if (!gone) setState('failed')
      }
    })()
    return () => {
      gone = true
      own?.dispose()
      stage.current = null
    }
  }, [subject, layers])

  useEffect(() => {
    if (state === 'ready') stage.current?.apply(look)
  }, [look, state])

  // The panels lie over the canvas: the model keeps to the free part of it.
  useEffect(() => {
    const wide = matchMedia('(min-width: 900px)')
    const set = (): void =>
      stage.current?.setInset(wide.matches ? { left: 300, right: look.selected ? 340 : 0, top: 56, bottom: 90 } : { left: 0, right: 0, top: 56, bottom: look.selected ? innerHeight * 0.42 : 130 })
    set()
    wide.addEventListener('change', set)
    return () => wide.removeEventListener('change', set)
  }, [look.selected])

  // Layers that have something to take off, from the outside in; the last one stays.
  const present = useMemo(() => layers.map((l, i) => ({ ...l, i })).filter((l) => parts.some((p) => p.layer === l.id && modelled.has(p.key))), [layers, parts, modelled])
  const next = present.find((l) => l.i >= look.layersOff)
  const taken = present.filter((l) => l.i < look.layersOff)
  const part = parts.find((p) => p.key === look.selected?.kind)

  const fromList = (p: Item): void => {
    setListOpen(false)
    if (!modelled.has(p.key)) return change({ selected: { kind: p.key }, ghost: false })
    const rank = layers.findIndex((l) => l.id === p.layer)
    const hidden = new Set(look.hidden)
    hidden.delete(p.key)
    // A part that is off comes back, or there would be nothing to show.
    change({ selected: { kind: p.key }, ghost: true, hidden, isolated: null, layersOff: Math.min(look.layersOff, rank) })
    stage.current?.focus(p.key)
  }
  const reset = (): void => {
    setLook(START)
    stage.current?.apply(START)
    stage.current?.show('iso')
  }

  return (
    <div className="entry" data-state={state}>
      <div className="stage" ref={host} />
      <header className="bar">
        <a href={up} aria-label={t('back')}>←</a>
        <div>
          <h1>{subject.name[lang]}</h1>
          <p>
            {subject.note[lang]}
            {subject.draft && state === 'ready' && ` · ${t('draft', { n: modelled.size, all: parts.length })}`}
          </p>
        </div>
        <button className="list" onClick={() => setListOpen(!listOpen)} aria-expanded={listOpen}>{t('parts')}</button>
        {switchLang}
      </header>

      {state !== 'ready' && <p className="message" role="status">{t(MESSAGES[state])}</p>}

      {(state === 'ready' || state === 'absent') && (
        <>
          <aside className={listOpen ? 'side open' : 'side'}>
            <Tree key={subject.id} folded={subject.whole} parts={parts} layers={layers} modelled={modelled} hidden={look.hidden} selected={look.selected?.kind ?? null} onSelect={fromList} />
          </aside>

          {state === 'ready' && (
            <div className="tools">
              <div className="views" role="group" aria-label={t('view')}>
                {VIEWS.map((v) => <button key={v} onClick={() => stage.current?.show(v)}>{t(v)}</button>)}
              </div>
              <div className="row">
                <label className="explode">
                  {t('explode')}
                  <input type="range" min={0} max={100} value={Math.round(look.explode * 100)} onChange={(e) => change({ explode: Number(e.target.value) / 100 })} />
                </label>
                <button disabled={!taken.length} onClick={() => change({ layersOff: taken.at(-1)!.i, isolated: null })} aria-label={t('putBack')} title={t('putBack')}>−</button>
                <button
                  className="main" disabled={!next || present.length < 2 || next === present.at(-1)}
                  title={next ? `${t('nextLayer')}: ${next.name[lang]}` : t('allOff')}
                  onClick={() => change({ layersOff: next!.i + 1, isolated: null, selected: null, ghost: false })}
                >
                  {t('takeOff')}
                </button>
                {look.hidden.size > 0 && <button onClick={() => change({ hidden: new Set() })}>{t('bring')} ({look.hidden.size})</button>}
                <button onClick={reset}>{t('reset')}</button>
              </div>
            </div>
          )}

          {part && (
            <Card
              part={part} entry={part.entry} by={part.by} numbersBy={part.numbersBy} own={subject.whole} modelled={modelled.has(part.key)} isolated={look.isolated === part.key}
              onClose={() => change({ selected: null, ghost: false, isolated: null })}
              onHide={() => change({ hidden: new Set([...look.hidden, part.key]), selected: null, ghost: false, isolated: null })}
              onIsolate={() => {
                const on = look.isolated !== part.key
                change({ isolated: on ? part.key : null, ghost: false })
                if (on) stage.current?.focus(part.key)
              }}
            />
          )}
        </>
      )}
    </div>
  )
}
