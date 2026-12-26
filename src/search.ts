import type { Part } from './catalogue.ts'

const plain = (text: string): string => text.toLowerCase().replaceAll('ё', 'е').replace(/[‑–—-]/g, '-')

/** Parts whose names (either language) hold every word, or one of whose numbers holds the text. */
export function search<T extends Part>(parts: T[], query: string): T[] {
  const words = plain(query).split(/\s+/).filter(Boolean)
  if (!words.length) return parts
  const number = query.replace(/[\s-]/g, '').toUpperCase()
  return parts.filter((p) => {
    const names = plain(`${p.name.ru} ${p.name.en}`)
    return words.every((w) => names.includes(w)) || (number.length > 2 && (p.partNumber ?? []).some((n) => n.value.includes(number)))
  })
}
