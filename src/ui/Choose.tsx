import { entries, modelsOf, type Entry } from '../catalogue.ts'
import { TYPE_WORDS, useText, type Word } from '../i18n.ts'
import { form, REPO, type Form } from '../project.ts'
import { entrySteps, FIRST, link, slug, WHOLE, type Branch, type Place } from '../route.ts'
import { FOLDERS, TYPES } from '../types.ts'

export function Start({ last }: { last: Entry | undefined }) {
  const { t, lang } = useText()
  return (
    <section>
      <h1>{t('what')}</h1>
      <nav className="options">
        <a href={link('vehicle')}>
          <b>{t('vehicle')}</b>
        </a>
        {FIRST.map((type) => (
          <a key={type} href={link(type)}>
            <b>{t(TYPE_WORDS[type].title)}</b>
          </a>
        ))}
      </nav>
      {last && (
        <p className="last">
          {t('last')}: <a href={link(...entrySteps(last))}>{`${last.name[lang]}, ${last.version[lang]}`}</a>
        </p>
      )}
      <p>
        <a href={link('next')}>{t('next')}</a>
      </p>
    </section>
  )
}

const questions = (branch: Branch): [Word, Word, Word] => (branch === 'vehicle' ? ['make', 'model', 'year'] : ['make', TYPE_WORDS[branch].title, 'version'])

export function Choose({ place, path }: { place: Extract<Place, { at: 'choice' }>; path: string[] }) {
  const { t } = useText()
  return (
    <section>
      <Back path={path} />
      <h1>{t(questions(place.branch)[place.level])}</h1>
      <nav className="options">
        {place.options.map((o) => (
          <a key={o.step} href={link(...path, o.step)} className={place.options.length === 1 ? 'chosen' : undefined}>
            <b>{o.title}</b>
            {o.note && <span>{o.note}</span>}
          </a>
        ))}
      </nav>
      <Missing branch={place.branch} path={path} />
    </section>
  )
}

const REQUESTS: Partial<Record<Branch, [Form, Word]>> & Record<'vehicle', [Form, Word]> = {
  vehicle: ['vehicle-request', 'noCar'], engine: ['engine-request', 'noEngine'], gearbox: ['gearbox-request', 'noGearbox'],
}

/** The way to ask for what is not in the list; what was chosen already is filled in. */
function Missing({ branch, path }: { branch: Branch; path: string[] }) {
  const { t } = useText()
  const chosen = entries.find((e) => slug(e.make) === path[1])?.make ?? ''
  const [ask, words] = REQUESTS[branch] ?? REQUESTS.vehicle
  return (
    <p className="last">
      <a href={form(ask, chosen ? { make: chosen } : {})} target="_blank" rel="noreferrer">
        {t(words)}
      </a>
    </p>
  )
}

export function Foot() {
  const { t } = useText()
  return (
    <footer>
      <p>{t('disclaimer')}</p>
      <p>
        <a href={REPO} target="_blank" rel="noreferrer">GitHub</a>
        <a href={link('next')}>{t('next')}</a>
        <a href={link('support')}>{t('support')}</a>
        <a href={form('bug')} target="_blank" rel="noreferrer">{t('bug')}</a>
      </p>
      <p>{t('licences')}</p>
    </footer>
  )
}

export function VehiclePage({ place, path }: { place: Extract<Place, { at: 'vehicle' | 'whole' }>; path: string[] }) {
  const { t, lang } = useText()
  const { vehicle, year } = place
  const fitted = TYPES.flatMap((type) => entries.filter((e) => e.type === type && year[FOLDERS[type]]?.includes(e.id)))
  return (
    <section>
      <Back path={path} />
      <h1>{`${vehicle.make} ${vehicle.model}, ${year.year}`}</h1>
      <p>{t(year.scene ? 'byPart' : 'noVehicle')}</p>
      <nav className="options">
        {year.scene && (
          <a href={link(...path, WHOLE)} className="chosen">
            <span>{t('vehicle')}</span>
            <b>{t('whole')}</b>
            <span>{year.scene.map((s) => entries.find((e) => e.id === s.entry)!).map((e) => t(TYPE_WORDS[e.type].title)).join(', ')}</span>
          </a>
        )}
        {fitted.map((e) => (
          <a key={e.id} href={link(...entrySteps(e))} className={fitted.length === 1 && !year.scene ? 'chosen' : undefined}>
            <span>{t(TYPE_WORDS[e.type].title)}</span>
            <b>{e.name[lang]}</b>
            <span>{modelsOf(e).length ? e.version[lang] : t('notModelled')}</span>
          </a>
        ))}
      </nav>
    </section>
  )
}

export function Lost() {
  const { t } = useText()
  return (
    <section>
      <h1>{t('lost')}</h1>
      <a href="#/">{t('toStart')}</a>
    </section>
  )
}

export function Back({ path }: { path: string[] }) {
  const { t } = useText()
  return (
    <a className="back" href={link(...path.slice(0, -1))}>
      ← {t('back')}
    </a>
  )
}
