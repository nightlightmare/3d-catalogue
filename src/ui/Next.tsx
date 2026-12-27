import { TYPE_WORDS, useText } from '../i18n.ts'
import { NEXT } from '../next.ts'
import { form, WISHES } from '../project.ts'
import { TYPES } from '../types.ts'
import { Back } from './Choose.tsx'

/** What will be taken apart next, a list per type, and the ways to have a say in it. */
export function NextPage() {
  const { t, lang } = useText()
  return (
    <section>
      <Back path={['next']} />
      <h1>{t('next')}</h1>
      <p>{t('nextOrder')}</p>
      {TYPES.map((type) => ({ type, list: NEXT.filter((n) => n.type === type) })).filter(({ list }) => list.length).map(({ type, list }) => (
        <div key={type} className="queue">
          <h2>{t(TYPE_WORDS[type].many)}</h2>
          <ol>
            {list.map((n) => (
              <li key={n.code}>
                <b>{`${n.make} ${n.code}`}</b>
                <span>{n.what[lang]}</span>
                <span>{n.cars[lang]}</span>
              </li>
            ))}
          </ol>
        </div>
      ))}
      <p className="queue-links">
        <a href={form('engine-request')} target="_blank" rel="noreferrer">{t('suggest')}</a>
        <a href={form('gearbox-request')} target="_blank" rel="noreferrer">{t('suggestGearbox')}</a>
        <a href={WISHES} target="_blank" rel="noreferrer">{t('wishes')}</a>
      </p>
    </section>
  )
}
