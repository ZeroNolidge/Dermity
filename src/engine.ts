import raw from './images.json'
import { CONDITIONS, MORPH, UNITS, type Condition, type Track } from './content'
import { DESC, features, gradeName, gradeText, sentence, stock, ticks, unlike } from './describe'

export interface Img { id: string; cond: string; credit: string; source: string; license: string; licenseUrl: string; title: string; w: number; h: number; cropped?: boolean; dermoscopy?: boolean }
export const IMAGES = raw as Img[]
export const COND = Object.fromEntries(CONDITIONS.map(c => [c.id, c])) as Record<string, Condition>
export const imagesOf = (id: string) => IMAGES.filter(i => i.cond === id)
export const URGENCY = ['Routine: treat or reassure', 'Prompt: work up within days to weeks', 'Emergency: same-day hospital care'] as const

// ---------- Saved progress
export interface Day { p: number; x: number; c: number; n: number } // pictures, XP, correct, answered
export interface Card { b: number; due: string; s: number; c: number; t: number } // box, due date, seen, correct, last answered
/** When to ask for typed answers: as each diagnosis gets familiar, from the start, or never. */
export type Typing = 'auto' | 'always' | 'off'
export interface State { v: 1; name: string; track: Track; goal: number; sound: boolean; typing: Typing; days: Record<string, Day>; cards: Record<string, Card>; lessons: Record<string, number>; daily: Record<string, true>; profileAt: number }
export const freshState = (): State => ({ v: 1, name: '', track: 'core', goal: 1, sound: true, typing: 'auto', days: {}, cards: {}, lessons: {}, daily: {}, profileAt: 0 })

// ---------- Dates (local calendar days as YYYY-MM-DD)
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const dayNum = (k: string) => { const [y, m, d] = k.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5) }
export const addDays = (k: string, n: number) => new Date((dayNum(k) + n) * 864e5).toISOString().slice(0, 10)
export const weekKey = (k: string) => addDays(k, -((dayNum(k) + 3) % 7)) // the Monday of that week

// ---------- Streaks: replayed from the day log, so two devices always agree
export const MAX_FREEZES = 2
export interface Streak { current: number; best: number; freezes: number; frozen: string[]; doneToday: boolean }
export function streak(days: Record<string, Day>, today: string): Streak {
  const active = Object.keys(days).filter(k => days[k].p > 0 && k <= today).sort()
  let cur = 0, best = 0, freezes = 0
  let frozen: string[] = []
  if (active.length) for (let k = active[0]; k <= today; k = addDays(k, 1)) {
    if (days[k]?.p > 0) { cur++; best = Math.max(best, cur); if (cur % 7 === 0) freezes = Math.min(MAX_FREEZES, freezes + 1) }
    else if (k === today) break // today is not lost until it ends
    else if (cur > 0 && freezes > 0) { freezes--; frozen.push(k) }
    else cur = 0
  }
  return { current: cur, best, freezes, frozen, doneToday: (days[today]?.p ?? 0) > 0 }
}

export const totalXp = (s: State) => Object.values(s.days).reduce((a, d) => a + d.x, 0)
export const weekXp = (s: State, week: string) => Object.entries(s.days).reduce((a, [k, d]) => a + (weekKey(k) === week ? d.x : 0), 0)
/** Level n starts at 50·n·(n−1) XP. */
export function level(xp: number) { const n = Math.floor((1 + Math.sqrt(1 + xp / 12.5)) / 2); return { n, into: xp - 50 * n * (n - 1), size: 100 * n } }

// ---------- Questions
/** morph: pick the best description. parts: tick every term that fits. type-*: free text. */
export type Kind = 'dx' | 'morph' | 'parts' | 'next' | 'triage' | 'type-dx' | 'type-desc'
export const describes = (k: Kind) => k === 'morph' || k === 'parts' || k === 'type-desc'
export const typed = (k: Kind) => k === 'type-dx' || k === 'type-desc'
export interface Question { key: string; kind: Kind; cond: string; img: string; prompt: string; stem?: string; options: string[]; answer: string; answers?: string[]; why: string }
export type Rng = () => number
export function seeded(seed: number): Rng { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
export function shuffle<T>(a: readonly T[], r: Rng): T[] { const o = [...a]; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [o[i], o[j]] = [o[j], o[i]] } return o }

export function makeQuestion(cond: string, kind: Kind, img: string, r: Rng = Math.random): Question {
  const c = COND[cond], base = { key: `${img}:${kind}`, kind, cond, img }
  const derm = IMAGES.find(i => i.id === img)?.dermoscopy
  if (kind === 'dx') return { ...base, prompt: derm ? 'Dermoscopy view. What is this?' : 'What is the most likely diagnosis?', options: shuffle([c.name, ...c.ddx], r), answer: c.name, why: c.clue }
  if (kind === 'triage') return { ...base, prompt: `This is ${inSentence(c.name)}. How fast do you act?`, options: [...URGENCY], answer: URGENCY[c.urgency], why: c.pearl }
  if (kind === 'next') return { ...base, prompt: c.next.q, options: shuffle([c.next.a, ...c.next.w], r), answer: c.next.a, why: c.next.why }
  if (kind === 'type-dx') return { ...base, prompt: `${HINT[cond] ?? ''}What is your diagnosis?`, options: [], answer: c.name, why: c.clue }
  const thing = features(img).some(f => f.ids[0] === 'hairloss') ? 'finding' : c.unit === 'spots' || features(img).some(f => f.ids.includes('solitary')) ? 'lesion' : 'rash'
  const full = DESC[img] ? `In full: ${sentence(img)}.` : c.clue
  if (kind === 'type-desc') return { ...base, prompt: `Describe this ${thing} in your own words.`, options: [], answer: sentence(img), why: '' }
  if (kind === 'parts') {
    const { right, wrong } = ticks(img), used: Record<string, number> = {}
    const bad = shuffle(wrong, r).filter(t => (used[t.group ?? t.label] = (used[t.group ?? t.label] ?? 0) + 1) < 3).slice(0, 6 - right.length).map(t => t.label)
    return { ...base, prompt: `How would you describe this ${thing}? Pick every term that fits.`, options: shuffle([...right, ...bad], r).map(cap), answer: right.map(cap).join(', '), answers: right.map(cap), why: full }
  }
  const m = MORPH[img] ?? describeChoices(img, r)
  return { ...base, prompt: derm ? 'What do you see on dermoscopy?' : `How would you describe this ${thing}?`, options: shuffle(m, r), answer: m[0], why: full }
}
// Zoster and simplex can look the same in a photo, so typed answers get the history that separates them.
const HINT: Record<string, string> = { hsv: 'It keeps coming back in this same spot. ', zoster: 'It hurt before the rash came, and it stops at the midline. ' }
const cap = (s: string) => s[0].toUpperCase() + s.slice(1)
const CLINICAL = Object.keys(DESC)
/** The right description plus three from pictures whose lesions are clearly different. */
function describeChoices(img: string, r: Rng) {
  const out = [sentence(img, false)], others = CLINICAL.filter(x => unlike(img, x))
  for (const s of others.length < 8 ? shuffle(stock(img), r) : shuffle(others, r).map(x => sentence(x, false))) { if (!out.includes(s)) out.push(s); if (out.length === 4) break }
  return out
}
/** Describe questions that work for this picture, multiple choice first. */
export const describeKinds = (img: string): Kind[] => [...(DESC[img] && ticks(img).right.length > 1 ? ['parts' as const] : []), ...(MORPH[img] || DESC[img] ? ['morph' as const] : [])]

/** Whether an answer is right. `picked` holds the chosen options, or the typed text. */
export const isRight = (q: Question, picked: string[]) => q.kind === 'type-dx' ? gradeName(q.cond, picked[0] ?? '', CONDITIONS) : q.kind === 'type-desc' ? gradeText(q.img, picked[0] ?? '').ok
  : q.answers ? picked.length === q.answers.length && q.answers.every(a => picked.includes(a)) : picked[0] === q.answer
/** A missed typed question comes back as multiple choice. */
export const easier = (q: Question, r: Rng = Math.random) => q.kind === 'type-dx' ? makeQuestion(q.cond, 'dx', q.img, r) : q.kind === 'type-desc' ? makeQuestion(q.cond, describeKinds(q.img)[0], q.img, r) : q

// Typing starts once a diagnosis is familiar: its name at box 2, a full description at box 3.
const ready = (s: State | undefined, cond: string, box: number) => !!s && s.typing !== 'off' && (s.typing === 'always' || (s.cards[cond]?.b ?? 0) >= box)
const nameKind = (s: State | undefined, cond: string): Kind => ready(s, cond, 2) ? 'type-dx' : 'dx'
const describeKind = (s: State | undefined, cond: string, img: string, i: number): Kind => { const k = describeKinds(img); return DESC[img] && ready(s, cond, 3) ? 'type-desc' : k[i % k.length] }
const inSentence = (n: string) => /^([A-Z]{2}|Stevens|Kawasaki|Bowen|Reed|Darier|Kaposi|Merkel)/.test(n) ? n : n[0].toLowerCase() + n.slice(1)

const pick = <T,>(a: readonly T[], r: Rng) => a[Math.floor(r() * a.length)]

/** Two questions per diagnosis on the same picture. "Describe" comes before the diagnosis, the others after. */
export function buildSession(conds: string[], r: Rng = Math.random, twoEach = true, s?: State): Question[] {
  const first: Question[] = [], second: Question[] = []
  shuffle(conds, r).forEach((id, i) => {
    const imgs = imagesOf(id), described = imgs.filter(x => describeKinds(x.id).length), dx = nameKind(s, id)
    // A review asks for the name each time, and for a typed description of the best-known ones.
    const extra: Kind = twoEach ? (['morph', 'next', 'morph', 'triage'] as const)[i % 4] : i % 2 === 0 && ready(s, id, 3) ? 'morph' : 'dx'
    if (extra === 'morph' && described.length) {
      const img = pick(described, r).id
      first.push(makeQuestion(id, describeKind(s, id, img, i / 2 | 0), img, r)); second.push(makeQuestion(id, dx, img, r))
    } else {
      const img = pick(imgs, r).id
      first.push(makeQuestion(id, dx, img, r))
      if (twoEach) second.push(makeQuestion(id, extra === 'morph' ? 'next' : extra, img, r))
    }
  })
  return [...first, ...second]
}

// ---------- Path
export interface Lesson { id: string; unit: string; title: string; conds: string[]; checkpoint: boolean }
export const LESSONS: Lesson[] = UNITS.flatMap(u => {
  const ids = CONDITIONS.filter(c => c.unit === u.id).map(c => c.id), n = Math.round(ids.length / 4), out: Lesson[] = []
  for (let i = 0; i < n; i++) {
    const part = ids.slice(Math.round(i * ids.length / n), Math.round((i + 1) * ids.length / n))
    out.push({ id: `${u.id}-${i + 1}`, unit: u.id, title: `Lesson ${i + 1}`, conds: part, checkpoint: false })
  }
  return [...out, { id: `${u.id}-check`, unit: u.id, title: 'Checkpoint', conds: ids, checkpoint: true }]
})
export const lessonQuestions = (l: Lesson, r: Rng = Math.random, s?: State) => l.checkpoint ? buildSession(shuffle(l.conds, r).slice(0, 10), r, false, s) : buildSession(l.conds, r, true, s)

/** Eight pictures to describe, from diagnoses already met first. Only clinical photos, no dermoscopy. */
export function describeSession(s: State, r: Rng = Math.random): Question[] {
  const open = CONDITIONS.filter(c => s.cards[c.id] || boardsOpen(s) || UNITS.find(u => u.id === c.unit)!.track === 'core').map(c => c.id).filter(id => imagesOf(id).some(i => DESC[i.id]))
  const met = shuffle(open.filter(id => s.cards[id]), r), rest = shuffle(open.filter(id => !s.cards[id]), r)
  return [...met, ...rest].slice(0, 8).map((id, i) => { const img = pick(imagesOf(id).filter(x => DESC[x.id]), r).id; return makeQuestion(id, describeKind(s, id, img, i), img, r) })
}

/** Every core unit is open. Board units open for derm residents, or once all core checkpoints are passed. */
export const boardsOpen = (s: State) => s.track === 'boards' || UNITS.filter(u => u.track === 'core').every(u => s.lessons[`${u.id}-check`])
export function lessonOpen(s: State, l: Lesson) {
  if (UNITS.find(u => u.id === l.unit)!.track === 'boards' && !boardsOpen(s)) return false
  const mine = LESSONS.filter(x => x.unit === l.unit), i = mine.indexOf(l)
  return i === 0 || !!s.lessons[mine[i - 1].id]
}

/** Everyone on a track sees the same picture each day. No repeats until every diagnosis has been shown. */
export function dailyPick(track: Track, day: string) {
  const pool = CONDITIONS.filter(c => track === 'boards' || UNITS.find(u => u.id === c.unit)!.track === 'core').map(c => c.id)
  const n = dayNum(day), cycle = Math.floor(n / pool.length), cond = shuffle(pool, seeded(cycle * 7919 + pool.length))[n % pool.length]
  const imgs = imagesOf(cond)
  return { cond, img: imgs[cycle % imgs.length].id }
}
export function dailyQuestions(track: Track, day: string): Question[] {
  const { cond, img } = dailyPick(track, day), r = seeded(dayNum(day))
  const d = describeKinds(img) // always multiple choice, so it is the same for everyone
  return [...(d.length ? [makeQuestion(cond, d[dayNum(day) % d.length], img, r)] : []), makeQuestion(cond, 'dx', img, r), makeQuestion(cond, 'next', img, r)]
}

// ---------- Spaced repetition (Leitner boxes)
const GAPS = [1, 1, 3, 7, 16, 35]
export const MASTERED = 4
export const dueCards = (s: State, today: string) => Object.entries(s.cards).filter(([id, c]) => COND[id] && c.due <= today).sort((a, b) => a[1].due.localeCompare(b[1].due) || a[1].b - b[1].b).map(([id]) => id)

export const XP = { first: 10, retry: 4, combo: 5, daily: 10, finish: 10, perfect: 10 }
/** Records one answer. `retry` answers earn less and do not move the review schedule. A picture counts once per session. */
export function answer(s: State, q: Question, ok: boolean, o: { today: string; now: number; retry?: boolean; newPicture?: boolean; combo?: number }): { state: State; xp: number } {
  const d = s.days[o.today] ?? { p: 0, x: 0, c: 0, n: 0 }
  const xp = !ok ? 0 : o.retry ? XP.retry : XP.first + ((o.combo ?? 0) > 0 && o.combo! % 5 === 0 ? XP.combo : 0)
  const cards = { ...s.cards }
  // Describing a picture earns XP, but only questions about the diagnosis move its review date.
  if (!o.retry && !describes(q.kind)) {
    const c = cards[q.cond] ?? { b: 0, due: o.today, s: 0, c: 0, t: 0 }
    // Move up one box at most once a day, so cramming does not count as long-term memory.
    const sameDay = c.t > 0 && dayKey(new Date(c.t)) === o.today
    const b = ok ? (sameDay ? Math.max(c.b, 1) : Math.min(5, c.b + 1)) : 1
    cards[q.cond] = { b, due: addDays(o.today, GAPS[b]), s: c.s + 1, c: c.c + (ok ? 1 : 0), t: o.now }
  }
  const day: Day = { p: d.p + (o.newPicture ? 1 : 0), x: d.x + xp, c: d.c + (ok && !o.retry ? 1 : 0), n: d.n + (o.retry ? 0 : 1) }
  return { state: { ...s, cards, days: { ...s.days, [o.today]: day } }, xp }
}
export const addXp = (s: State, today: string, x: number): State => { const d = s.days[today] ?? { p: 0, x: 0, c: 0, n: 0 }; return { ...s, days: { ...s.days, [today]: { ...d, x: d.x + x } } } }
/** Stars by first-try accuracy: 3 = perfect, 2 = 75% or more, 1 = finished. */
export const stars = (correct: number, total: number) => correct === total ? 3 : correct / total >= 0.75 ? 2 : 1

// ---------- Badges: worked out from progress, never stored
export interface Badge { id: string; name: string; how: string; have: number; need: number }
export function badges(s: State, today: string): Badge[] {
  const st = streak(s.days, today), pics = Object.values(s.days).reduce((a, d) => a + d.p, 0)
  const unitPassed = (id: string) => s.lessons[`${id}-check`] ? 1 : 0
  const b = (id: string, name: string, how: string, have: number, need: number) => ({ id, name, how, have: Math.min(have, need), need })
  return [
    b('first', 'First look', 'Answer your first picture', pics, 1),
    b('week', 'Seven straight', 'Keep a 7-day streak', st.best, 7),
    b('month', 'Skin in the game', 'Keep a 30-day streak', st.best, 30),
    b('hundred', 'Hundred pictures', 'Answer 100 pictures', pics, 100),
    b('perfect', 'Clear margins', 'Finish 5 lessons with no misses', Object.values(s.lessons).filter(x => x === 3).length, 5),
    b('urgent', 'First responder', 'Pass the Can’t miss checkpoint', unitPassed('emergencies'), 1),
    b('dermoscopy', 'Polarized', 'Pass the dermoscopy checkpoint', unitPassed('dermoscopy'), 1),
    b('master', 'Attending eye', 'Master 25 diagnoses', Object.values(s.cards).filter(c => c.b >= MASTERED).length, 25),
  ]
}

// ---------- Merge two copies (this device and the cloud). Order does not matter; progress is never lost.
export function merge(a: State, b: State): State {
  const keys = <T,>(x: Record<string, T>, y: Record<string, T>) => [...new Set([...Object.keys(x), ...Object.keys(y)])]
  const days: State['days'] = {}, cards: State['cards'] = {}, lessons: State['lessons'] = {}
  for (const k of keys(a.days, b.days)) { const x = a.days[k], y = b.days[k]; days[k] = x && y ? { p: Math.max(x.p, y.p), x: Math.max(x.x, y.x), c: Math.max(x.c, y.c), n: Math.max(x.n, y.n) } : x ?? y }
  for (const k of keys(a.cards, b.cards)) { const x = a.cards[k], y = b.cards[k]; cards[k] = x && y ? (x.t > y.t || (x.t === y.t && x.s >= y.s) ? x : y) : x ?? y }
  for (const k of keys(a.lessons, b.lessons)) lessons[k] = Math.max(a.lessons[k] ?? 0, b.lessons[k] ?? 0)
  const p = a.profileAt >= b.profileAt ? a : b
  return { v: 1, name: p.name, track: p.track, goal: p.goal, sound: p.sound, typing: p.typing, profileAt: p.profileAt, days, cards, lessons, daily: { ...a.daily, ...b.daily } }
}
