import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CONDITIONS, MORPH, UNITS } from '../../src/content'
import { ALIAS, DESC, features, gradeName, gradeText, sentence, TERMS, ticks } from '../../src/describe'
import * as E from '../../src/engine'

const day = (p = 1): E.Day => ({ p, x: 10 * p, c: p, n: p })
const run = (from: string, n: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => [E.addDays(from, i), day()]))

describe('content', () => {
  it('every diagnosis has a picture, four distinct options, and a known unit', () => {
    for (const c of CONDITIONS) {
      expect(E.imagesOf(c.id).length, c.id).toBeGreaterThan(0)
      expect(new Set([c.name, ...c.ddx]).size, c.id).toBe(4)
      expect(new Set([c.next.a, ...c.next.w]).size, c.id).toBe(4)
      expect(UNITS.some(u => u.id === c.unit)).toBe(true)
    }
    expect(new Set(CONDITIONS.map(c => c.id)).size).toBe(CONDITIONS.length)
  })
  it('every picture exists, belongs to a diagnosis, and carries its licence and credit', () => {
    for (const i of E.IMAGES) {
      expect(existsSync(`public/img/${i.id}.webp`), i.id).toBe(true)
      expect(E.COND[i.cond], i.id).toBeTruthy()
      expect(i.credit && i.source).toBeTruthy()
      expect(i.licenseUrl).toMatch(/^https:/)
      expect(i.license).not.toMatch(/ND/) // crops are derivatives
    }
  })
  it('descriptions point at real pictures', () => {
    for (const [k, v] of Object.entries(MORPH)) { expect(E.IMAGES.some(i => i.id === k), k).toBe(true); expect(new Set(v).size, k).toBe(4) }
  })
})

describe('streaks', () => {
  it('counts consecutive days, and today is not lost until it ends', () => {
    expect(E.streak(run('2026-01-01', 3), '2026-01-03')).toMatchObject({ current: 3, doneToday: true })
    expect(E.streak(run('2026-01-01', 3), '2026-01-04')).toMatchObject({ current: 3, doneToday: false })
    expect(E.streak(run('2026-01-01', 3), '2026-01-05').current).toBe(0)
  })
  it('earns a freeze after 7 days, spends it on a missed day, then breaks', () => {
    const d = run('2026-01-01', 7)
    expect(E.streak(d, '2026-01-07').freezes).toBe(1)
    expect(E.streak(d, '2026-01-09')).toMatchObject({ current: 7, freezes: 0, frozen: ['2026-01-08'] })
    expect(E.streak(d, '2026-01-10').current).toBe(0)
    expect(E.streak({ ...d, '2026-01-09': day() }, '2026-01-09').current).toBe(8)
  })
  it('caps freezes and survives month, year and DST edges', () => {
    expect(E.streak(run('2025-12-20', 100), E.addDays('2025-12-20', 99))).toMatchObject({ current: 100, freezes: E.MAX_FREEZES })
  })
  it('opening the app without answering does not count', () => expect(E.streak({ '2026-01-01': day(0) }, '2026-01-01').current).toBe(0))
})

describe('dates', () => {
  it('weeks start on Monday', () => {
    expect(E.weekKey('2026-12-30')).toBe('2026-12-28')
    expect(E.weekKey('2026-12-28')).toBe('2026-12-28')
    expect(E.weekKey('2026-12-27')).toBe('2026-12-21')
  })
})

describe('lessons', () => {
  it('cover every diagnosis once, with a checkpoint per unit', () => {
    expect(E.LESSONS.filter(l => !l.checkpoint).flatMap(l => l.conds).sort()).toEqual(CONDITIONS.map(c => c.id).sort())
    expect(E.LESSONS.filter(l => l.checkpoint)).toHaveLength(UNITS.length)
  })
  it('never reveal a diagnosis before asking for it, and always include the answer', () => {
    for (let seed = 0; seed < 40; seed++) for (const l of E.LESSONS) {
      const qs = E.lessonQuestions(l, E.seeded(seed))
      expect(new Set(qs.map(q => q.key)).size).toBe(qs.length)
      qs.forEach((q, i) => {
        if (!q.answers) expect(q.options).toContain(q.answer)
        if (q.kind === 'triage' || q.kind === 'next') expect(qs.slice(0, i).some(x => x.kind === 'dx' && x.cond === q.cond)).toBe(true)
        if (E.describes(q.kind)) expect(qs.slice(0, i).some(x => x.cond === q.cond)).toBe(false)
      })
    }
  })
  it('board units open for derm residents or after every core checkpoint', () => {
    const s = E.freshState(), b = E.LESSONS.find(l => l.unit === 'blisters')!
    expect(E.lessonOpen(s, b)).toBe(false)
    expect(E.lessonOpen({ ...s, track: 'boards' }, b)).toBe(true)
    const all = Object.fromEntries(UNITS.filter(u => u.track === 'core').map(u => [`${u.id}-check`, 1]))
    expect(E.lessonOpen({ ...s, lessons: all }, b)).toBe(true)
  })
})

describe('daily picture', () => {
  it('is the same for everyone and does not repeat within a cycle', () => {
    expect(E.dailyQuestions('core', '2026-12-30')).toEqual(E.dailyQuestions('core', '2026-12-30'))
    const n = CONDITIONS.length, start = E.addDays('1970-01-01', n * 260)
    expect(new Set(Array.from({ length: n }, (_, i) => E.dailyPick('boards', E.addDays(start, i)).cond)).size).toBe(n)
  })
})

describe('answers', () => {
  const q = E.makeQuestion('eczema', 'dx', 'eczema-1'), at = (d: string) => new Date(d + 'T12:00').getTime()
  it('schedules reviews further out, once a day, and resets on a miss', () => {
    let s = E.answer(E.freshState(), q, true, { today: '2026-01-01', now: at('2026-01-01'), newPicture: true }).state
    expect(s.cards.eczema).toMatchObject({ b: 1, due: '2026-01-02' })
    s = E.answer(s, q, true, { today: '2026-01-01', now: at('2026-01-01') }).state
    expect(s.cards.eczema.b).toBe(1)
    s = E.answer(s, q, true, { today: '2026-01-02', now: at('2026-01-02') }).state
    expect(s.cards.eczema).toMatchObject({ b: 2, due: '2026-01-05' })
    s = E.answer(s, q, false, { today: '2026-01-05', now: at('2026-01-05') }).state
    expect(s.cards.eczema).toMatchObject({ b: 1, due: '2026-01-06' })
    expect(E.dueCards(s, '2026-01-06')).toEqual(['eczema'])
  })
  it('a wrong answer still counts toward the daily picture', () => {
    const s = E.answer(E.freshState(), q, false, { today: '2026-01-01', now: 1, newPicture: true }).state
    expect(E.streak(s.days, '2026-01-01').current).toBe(1)
    expect(E.totalXp(s)).toBe(0)
  })
  it('levels line up with their thresholds', () => {
    expect([0, 99, 100, 299, 300].map(x => E.level(x).n)).toEqual([1, 1, 2, 2, 3])
    expect(E.level(100)).toMatchObject({ into: 0, size: 200 })
  })
})

describe('merge', () => {
  it('keeps the most progress whichever side is first', () => {
    const a = { ...E.freshState(), name: 'A', profileAt: 5, days: { '2026-01-01': day(2) }, lessons: { x: 3 }, cards: { eczema: { b: 3, due: '2026-01-09', s: 3, c: 3, t: 10 } } }
    const b = { ...E.freshState(), name: 'B', profileAt: 9, days: { '2026-01-01': day(1), '2026-01-02': day(1) }, lessons: { x: 1, y: 2 }, cards: { eczema: { b: 1, due: '2026-01-10', s: 4, c: 3, t: 20 } } }
    const m = E.merge(a, b)
    expect(m).toEqual(E.merge(b, a)); expect(E.merge(m, a)).toEqual(m)
    expect(m).toMatchObject({ name: 'B', lessons: { x: 3, y: 2 } })
    expect(m.days['2026-01-01'].p).toBe(2); expect(m.cards.eczema.t).toBe(20)
  })
})

describe('describing', () => {
  const name = (id: string, x: string) => gradeName(id, x, CONDITIONS)
  it('every clinical photo has a description made of known terms', () => {
    for (const i of E.IMAGES) if (!i.dermoscopy) expect(DESC[i.id] || MORPH[i.id], i.id).toBeTruthy()
    for (const k of Object.keys(DESC)) {
      expect(E.IMAGES.some(i => i.id === k && !i.dermoscopy), k).toBe(true)
      for (const t of DESC[k].split(/[ /]/)) expect(TERMS[t], `${k} ${t}`).toBeTruthy()
      expect(features(k)[0].cat, k).toBe('lesion')
      expect(features(k).every(f => f.ids.every(t => f.cat === 'lesion' ? true : TERMS[t].cat !== 'lesion')), k).toBe(true)
    }
    for (const c of CONDITIONS) expect(ALIAS[c.id], c.id).toBeTruthy()
  })
  it('its own model description always passes', () => { for (const k of Object.keys(DESC)) expect(gradeText(k, sentence(k)).marks.filter(m => !m.hit), `${k}: ${sentence(k)}`).toEqual([]) })
  it('questions have distinct options, and no wrong term that is also right', () => {
    for (const k of Object.keys(DESC)) for (const kind of E.describeKinds(k)) for (let n = 0; n < 5; n++) {
      const q = E.makeQuestion(E.IMAGES.find(i => i.id === k)!.cond, kind, k, E.seeded(n))
      expect(new Set(q.options).size, k).toBe(kind === 'parts' ? 6 : 4)
      expect(E.isRight(q, q.answers ?? [q.answer])).toBe(true); expect(E.isRight(q, q.answers ? q.options : [q.options.find(o => o !== q.answer)!])).toBe(false)
    }
    for (const k of Object.keys(DESC)) { const ok = new Set(features(k).flatMap(f => f.ids).map(t => TERMS[t].label)); expect(ticks(k).wrong.filter(t => ok.has(t.label)), k).toEqual([]) }
  })
  it('grades typed descriptions', () => {
    expect(gradeText('psoriasis-2', 'well demarcated pink plaque with silvery scale on the elbow').ok).toBe(true)
    expect(gradeText('psoriasis-2', 'red thing on arm').ok).toBe(false)
    expect(gradeText('psoriasis-2', 'pink plaque without scale').marks.find(m => m.name === 'Surface')!.hit).toBe(false)
    expect(gradeText('urticaria-1', 'Pink wheals on the trunk, no scale').marks.every(m => m.hit)).toBe(true)
    expect(gradeText('vasculitis-1', 'non-blanching purple papules on the legs').ok).toBe(true)
    expect(gradeText('vitiligo-3', 'depigmented patches on the ankle').ok).toBe(true)
    expect(gradeText('bp-1', '').ok).toBe(false)
  })
  it('grades typed diagnoses, with short names and typos', () => {
    for (const c of CONDITIONS) expect(name(c.id, c.name), c.id).toBe(true)
    for (const [id, x] of [['zoster', 'Shingles'], ['psoriasis', 'psoraisis'], ['bp', 'bullous pemphigoid.'], ['scc', 'SCC'], ['eczema', 'atopic dermatits'], ['enodosum', 'erythema nodosm'], ['mf', 'CTCL'], ['sjs', 'SJS/TEN']]) expect(name(id, x), x).toBe(true)
    for (const [id, x] of [['prosea', 'pityriasis rubra pilaris'], ['prp', 'pityriasis rosea'], ['enodosum', 'erythema multiforme'], ['tinea', 'tinea versicolor'], ['tinea', 'tinea capitis'], ['bcc', 'scc'], ['zoster', 'herpes simplex'], ['pv', 'pemphigoid'], ['psoriasis', ''], ['acne', 'ak']]) expect(name(id, x), `${id} ${x}`).toBe(false)
  })
  it('typing starts as a diagnosis gets familiar, and can be turned off', () => {
    const l = E.LESSONS[0], at = (b: number, typing: E.Typing) => ({ ...E.freshState(), typing, cards: Object.fromEntries(l.conds.map(c => [c, { b, due: '2026-01-01', s: 1, c: 1, t: 1 }])) })
    const kinds = (s: E.State) => new Set(E.lessonQuestions(l, E.seeded(1), s).map(q => q.kind))
    expect([...kinds(at(1, 'auto'))].some(E.typed)).toBe(false)
    expect(kinds(at(2, 'auto')).has('type-dx')).toBe(true); expect(kinds(at(2, 'auto')).has('type-desc')).toBe(false)
    expect(kinds(at(3, 'auto')).has('type-desc')).toBe(true)
    expect([...kinds(at(5, 'off'))].some(E.typed)).toBe(false); expect(kinds(at(0, 'always')).has('type-dx')).toBe(true)
    expect(E.easier(E.makeQuestion('eczema', 'type-dx', 'eczema-1')).kind).toBe('dx')
    expect(E.describeSession(at(3, 'auto'))).toHaveLength(8)
  })
  it('describing earns XP without moving the review date', () => {
    const s = E.answer(E.freshState(), E.makeQuestion('eczema', 'morph', 'eczema-1'), true, { today: '2026-01-01', now: 1, newPicture: true }).state
    expect(s.cards.eczema).toBeUndefined(); expect(s.days['2026-01-01']).toMatchObject({ p: 1, x: 10 })
  })
})
