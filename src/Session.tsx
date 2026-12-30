import confetti from 'canvas-confetti'
import { useEffect, useRef, useState } from 'react'
import * as E from './engine'
import { gradeText } from './describe'
import Mel from './Mel'
import type { Store } from './store'
import { Bar, Icon, plural, sound } from './ui'

export interface Run { title: string; questions: E.Question[]; lesson?: string; daily?: boolean }
const YAY = ['Nailed it.', 'Sharp eye.', 'Exactly right.', 'Textbook.', 'You saw it.', 'Great call.']
const OOF = ['Good try. This one fools people.', 'Not quite. You will see it again soon.', 'Close. Now it will stick.', 'That is how you learn it.']
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

export function Credit({ img }: { img: E.Img }) {
  return <p className="credit">Photo: <a href={img.source} target="_blank" rel="noreferrer">{img.credit}</a>, <a href={img.licenseUrl} target="_blank" rel="noreferrer">{img.license}</a>{img.cropped ? ', cropped' : ''}</p>
}

export default function Session({ run, store, onExit }: { run: Run; store: Store; onExit: () => void }) {
  const [queue, setQueue] = useState(() => run.questions.map(q => ({ q, retry: false })))
  const [at, setAt] = useState(0)
  const [choice, setChoice] = useState<string[]>([])
  const [checked, setChecked] = useState(false)
  const [tally, setTally] = useState({ right: 0, combo: 0, best: 0, xp: 0 })
  const [done, setDone] = useState<{ xp: number; stars: number; streakUp: boolean } | null>(null)
  const [quit, setQuit] = useState(false)
  const [flagged, setFlagged] = useState<string | null>(null)
  const seen = useRef(new Set<string>()), startedWithStreak = useRef(E.streak(store.state.days, E.dayKey()).doneToday)
  const zoom = useRef<HTMLDialogElement>(null), top = useRef<HTMLDivElement>(null)
  const undo = useRef<{ card?: E.Card; day?: E.Day; combo: number; fresh: boolean } | null>(null), [credited, setCredited] = useState(false)
  const { q, retry } = queue[Math.min(at, queue.length - 1)], typed = E.typed(q.kind), ok = credited || E.isRight(q, choice), given = choice.some(c => c.trim())
  const marks = checked && q.kind === 'type-desc' ? gradeText(q.img, choice[0]).marks : []
  // Keep the name back while it is still to be asked.
  const reveal = checked && !queue.slice(at + 1).some(x => x.q.cond === q.cond && (x.q.kind === 'dx' || x.q.kind === 'type-dx'))
  const pick = (o: string) => setChoice(c => q.answers ? (c.includes(o) ? c.filter(x => x !== o) : [...c, o]) : [o])
  const img = E.IMAGES.find(i => i.id === q.img)!, total = run.questions.length

  function check() {
    if (!given || checked) return
    const combo = ok && !retry ? tally.combo + 1 : ok ? tally.combo : 0
    undo.current = { card: store.state.cards[q.cond], day: store.state.days[E.dayKey()], combo: tally.combo, fresh: !seen.current.has(q.img) }
    const r = E.answer(store.state, q, ok, { today: E.dayKey(), now: Date.now(), retry, combo, newPicture: !seen.current.has(q.img) })
    seen.current.add(q.img)
    store.update(() => r.state)
    setTally(t => ({ right: t.right + (ok && !retry ? 1 : 0), combo, best: Math.max(t.best, combo), xp: t.xp + r.xp }))
    if (!ok) setQueue(x => [...x, { q: E.easier(q), retry: true }])
    setChecked(true); sound(ok ? 'right' : 'wrong', store.state.sound)
  }
  /** The grader only matches words, so a resident can overrule it. Puts the miss back and scores it as right. */
  function credit() {
    const u = undo.current, today = E.dayKey(); if (!u) return
    const combo = u.combo + 1, now = Date.now(); let xp = 0
    store.update(s => {
      const cards = { ...s.cards }, days = { ...s.days }
      if (u.card) cards[q.cond] = u.card; else if (!E.describes(q.kind)) delete cards[q.cond]
      if (u.day) days[today] = u.day; else delete days[today]
      const r = E.answer({ ...s, cards, days }, q, true, { today, now, combo, newPicture: u.fresh }); xp = r.xp
      return r.state
    })
    setTally(t => ({ right: t.right + 1, combo, best: Math.max(t.best, combo), xp: t.xp + xp }))
    setQueue(x => x.slice(0, -1)); setCredited(true); sound('right', store.state.sound)
  }
  function next() {
    if (at + 1 < queue.length) { setAt(at + 1); setChoice([]); setChecked(false); setCredited(false); setFlagged(null); return }
    const st = E.stars(tally.right, total), today = E.dayKey()
    const bonus = run.daily ? (store.state.daily[today] ? 0 : E.XP.daily) : E.XP.finish + (st === 3 ? E.XP.perfect : 0)
    store.update(s => {
      const x = E.addXp(s, today, bonus)
      return { ...x, lessons: run.lesson ? { ...x.lessons, [run.lesson]: Math.max(st, x.lessons[run.lesson] ?? 0) } : x.lessons, daily: run.daily ? { ...x.daily, [today]: true } : x.daily }
    })
    setDone({ xp: tally.xp + bonus, stars: st, streakUp: !startedWithStreak.current })
    sound('win', store.state.sound)
    if (!calm()) void confetti({ particleCount: 110, spread: 80, origin: { y: 0.4 }, colors: ['#f0588c', '#8f4fb0', '#ffb020', '#1c9a6c', '#ffc4c8'] })
  }
  useEffect(() => { top.current?.scrollTo(0, 0) }, [at])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (done || quit || zoom.current?.open || (e.target as HTMLElement).matches('input,textarea,a')) return
      const n = Number(e.key)
      if (!checked && n >= 1 && n <= q.options.length) pick(q.options[n - 1])
      else if (e.key === 'Enter' && !(e.target as HTMLElement).matches('button')) { e.preventDefault(); if (checked) next(); else check() }
    }
    addEventListener('keydown', key); return () => removeEventListener('keydown', key)
  })

  if (done) {
    const st = E.streak(store.state.days, E.dayKey())
    return (
      <div className="session finish">
        <Mel mood="cheer" size={190} />
        <h1>{run.daily ? 'Daily picture done' : done.stars === 3 ? 'Perfect. No misses.' : 'You finished it'}</h1>
        {run.lesson && <p className="stars" aria-label={`${done.stars} of 3 stars`}>{[1, 2, 3].map(n => <span key={n} className={n <= done.stars ? 'on' : ''}><Icon n="star" s={44} /></span>)}</p>}
        <dl className="tiles">
          <div><dt>XP earned</dt><dd>{done.xp}</dd></div>
          <div><dt>First try</dt><dd>{Math.round(100 * tally.right / total)}%</dd></div>
          <div><dt>Streak</dt><dd>{plural(st.current, 'day')}</dd></div>
        </dl>
        <p className="lead">{done.streakUp ? (st.current === 1 ? 'Your streak starts today. Come back tomorrow to keep it.' : `That is ${st.current} days in a row. See you tomorrow.`) : tally.right === total ? 'Every one right the first time.' : 'Anything you missed will come back for review.'}</p>
        <button className="btn" autoFocus onClick={onExit}>Continue</button>
      </div>
    )
  }
  return (
    <div className="session" ref={top}>
      <header className="sbar">
        <button className="ghost" aria-label="Leave this session" onClick={() => setQuit(true)}><Icon n="close" /></button>
        <Bar v={at + (checked ? 1 : 0)} max={queue.length} label="Session progress" />
        {tally.combo >= 2 && <span className="combo"><Icon n="bolt" s={18} />{tally.combo} in a row</span>}
      </header>
      <main className="q">
        <figure>
          <button className="photo" onClick={() => zoom.current?.showModal()} aria-label="Enlarge picture">
            <img src={`./img/${img.id}.webp`} alt={reveal || q.kind === 'triage' ? E.COND[q.cond].name : 'Clinical photo for this question'} width={img.w} height={img.h} />
            <span className="zoom"><Icon n="zoom" /></span>
          </button>
          {retry && <figcaption>Second look: you missed this one earlier.</figcaption>}
        </figure>
        <div className="ask">
          <h1 key={at}>{q.prompt}</h1>
          {q.kind === 'type-dx' && <form onSubmit={e => { e.preventDefault(); check() }}><input id="typed" className="typed" aria-label="Your diagnosis" placeholder="Type the diagnosis" autoFocus autoComplete="off" autoCapitalize="off" spellCheck={false} maxLength={80} readOnly={checked} value={choice[0] ?? ''} onChange={e => setChoice([e.target.value])} /><p className="fine">Abbreviations and small typos are fine.</p></form>}
          {q.kind === 'type-desc' && <textarea id="typed" className="typed" aria-label="Your description" placeholder="Lesion type, surface, shape, color, location" autoFocus rows={3} maxLength={400} readOnly={checked} value={choice[0] ?? ''} onChange={e => setChoice([e.target.value])} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); e.stopPropagation(); check() } }} />}
          {!typed && <div className={`options ${q.answers ? 'two' : ''}`} role={q.answers ? 'group' : 'radiogroup'} aria-label="Answers">
            {q.options.map((o, i) => {
              const on = choice.includes(o), fits = q.answers ? q.answers.includes(o) : o === q.answer
              const cls = checked ? (fits ? (q.answers && !on ? 'right missed' : 'right') : on ? 'wrong' : 'dim') : on ? 'picked' : ''
              return <button key={o} role={q.answers ? 'checkbox' : 'radio'} aria-checked={on} disabled={checked} className={`opt ${cls}`} onClick={() => pick(o)}><kbd>{q.answers && on ? <Icon n="check" s={18} /> : i + 1}</kbd><span>{o}</span>{checked && q.answers && fits && !on && <em>Missed</em>}</button>
            })}
          </div>}
        </div>
      </main>
      <footer className={`verdict ${checked ? (ok ? 'good' : 'bad') : ''}`} aria-live="polite">
        <div className="vin">
          {checked && <>
            <Mel mood={ok ? 'cheer' : 'oops'} size={84} />
            <div className="vtext">
              <h2>{(ok ? YAY : OOF)[(at + q.key.length) % (ok ? YAY : OOF).length]}</h2>
              {(!ok || typed) && <p><b>{q.kind === 'type-desc' ? 'One good answer' : 'Answer'}:</b> {q.answer}</p>}
              {marks.length > 0 && <ul className="marks">{marks.map(m => <li key={m.name} className={m.hit ? 'hit' : ''}><Icon n={m.hit ? 'check' : 'close'} s={18} /><span><b>{m.name}:</b> {m.want}<span className="sr">{m.hit ? ', included' : ', missing'}</span></span></li>)}</ul>}
              {typed && !ok && <button className="link" onClick={credit}>My answer was right. Count it.</button>}
              {q.why && <p>{q.why}</p>}
              {reveal && E.describes(q.kind) && <p><b>Diagnosis:</b> {E.COND[q.cond].name}</p>}
              {(q.kind === 'dx' || q.kind === 'type-dx') && <p><b>Pearl:</b> {E.COND[q.cond].pearl}</p>}
              <Credit img={img} />
              {store.user && store.cloud && (flagged === 'sent' ? <p className="credit">Thanks. The report was sent.</p> : flagged === null
                ? <button className="link" onClick={() => setFlagged('')}>Report a problem with this question</button>
                : <form className="flag" onSubmit={e => { e.preventDefault(); const n = String(new FormData(e.currentTarget).get('note')); store.cloud!.flag(store.user!.uid, q.key, n).then(() => setFlagged('sent'), () => setFlagged('fail')) }}>
                    <input name="note" id="flag-note" maxLength={1000} required placeholder="What is wrong?" aria-label="What is wrong?" autoFocus /><button>Send</button>
                    {flagged === 'fail' && <p>That did not send. Check your connection and try again.</p>}
                  </form>)}
            </div>
          </>}
          {checked ? <button className="btn" onClick={next} autoFocus>Continue</button> : <button className="btn" disabled={!given} onClick={check}>Check</button>}
        </div>
      </footer>
      <dialog ref={zoom} className="lightbox" onClick={() => zoom.current?.close()}>
        <img src={`./img/${img.id}.webp`} alt="Enlarged clinical photo" /><button className="btn small">Close</button>
      </dialog>
      {quit && <div className="scrim"><div className="card pop" role="alertdialog" aria-labelledby="qt">
        <Mel mood="oops" size={100} /><h2 id="qt">Leave now?</h2><p>Your answers so far are saved, but you will not finish {run.title}.</p>
        <button className="btn" autoFocus onClick={() => setQuit(false)}>Keep going</button><button className="link" onClick={onExit}>Leave</button>
      </div></div>}
    </div>
  )
}
