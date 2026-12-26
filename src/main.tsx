import { StrictMode, useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { entries, vehicles, type Lang } from './catalogue.ts'
import { LangContext, translate } from './i18n.ts'
import { remember, remembered } from './memory.ts'
import { above, link, parse, resolve } from './route.ts'
import { Choose, Foot, Lost, Start, VehiclePage } from './ui/Choose.tsx'
import { NextPage } from './ui/Next.tsx'
import { Support } from './ui/Support.tsx'
import { subjectOf, wholeOf } from './subject.ts'
import { ModelPage } from './ui/ModelPage.tsx'
import './style.css'

function App() {
  const [path, setPath] = useState(() => parse(location.hash))
  const [lang, setLang] = useState<Lang>(() => {
    const saved = remembered('lang') ?? navigator.language
    return saved.startsWith('ru') ? 'ru' : 'en'
  })
  useEffect(() => {
    const follow = (): void => setPath(parse(location.hash))
    addEventListener('hashchange', follow)
    return () => removeEventListener('hashchange', follow)
  }, [])

  const place = resolve(path, entries, vehicles, lang)
  const subject = useMemo(() => (place.at === 'entry' ? subjectOf(place.entry) : place.at === 'whole' ? wholeOf(place.vehicle, place.year) : null), [path.join('/')])
  const title = subject ? subject.name[lang] : translate(lang, 'title')
  useEffect(() => {
    document.documentElement.lang = lang
    document.title = title
    remember('lang', lang)
    if (place.at === 'entry') remember('last', place.entry.id)
  })

  const switchLang = (
    <button className="lang" onClick={() => setLang(lang === 'ru' ? 'en' : 'ru')} aria-label={lang === 'ru' ? 'Switch to English' : 'Переключить на русский'}>
      {lang === 'ru' ? 'EN' : 'RU'}
    </button>
  )
  return (
    <LangContext value={lang}>
      {subject ? (
        <ModelPage key={subject.id} subject={subject} up={link(...(place.at === 'entry' ? above(place.entry, vehicles) : path.slice(0, -1)))} switchLang={switchLang} />
      ) : (
        <main className="way">
          <header>
            <a href="#/">{translate(lang, 'title')}</a>
            {switchLang}
          </header>
          {place.at === 'start' && <Start last={entries.find((e) => e.id === remembered('last'))} />}
          {place.at === 'choice' && <Choose place={place} path={path} />}
          {place.at === 'vehicle' && <VehiclePage place={place} path={path} />}
          {place.at === 'support' && <Support />}
          {place.at === 'next' && <NextPage />}
          {place.at === 'lost' && <Lost />}
          <Foot />
        </main>
      )}
    </LangContext>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
