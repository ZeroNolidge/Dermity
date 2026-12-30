import type { CSSProperties } from 'react'
import { UNITS } from './content'
import * as E from './engine'
import Mel from './Mel'
import type { Run } from './Session'
import type { Store } from './store'
import { Bar, Icon, plural } from './ui'

const LAYERS = [['Stratum corneum', '#ffe9d6'], ['Stratum lucidum', '#ffd9cf'], ['Stratum granulosum', '#ffc4c8'], ['Stratum spinosum', '#f9adc0'], ['Stratum basale', '#ec92b8'],
  ['Papillary dermis', '#8f3f8f'], ['Reticular dermis', '#6d2f80'], ['Subcutis', '#512670'], ['Fascia', '#371b5a']]
const SWING = [0, 62, 88, 46, -20, -72, -80, -34]

export default function Learn({ store, today, st, start }: { store: Store; today: string; st: E.Streak; start: (r: Run) => void }) {
  const s = store.state, done = !!s.daily[today], daily = E.dailyQuestions(s.track, today), img = E.IMAGES.find(i => i.id === daily[0].img)!
  const seen = s.days[today]?.p ?? 0, due = E.dueCards(s, today), open = E.boardsOpen(s)
  const next = E.LESSONS.find(l => !s.lessons[l.id] && E.lessonOpen(s, l))
  const gone = st.current === 0 && st.best > 0
  const say = done ? (seen >= s.goal ? 'Goal met. I am so proud of us.' : `Daily done. ${plural(s.goal - seen, 'more picture')} to reach your goal.`)
    : st.doneToday ? 'Streak safe. The daily picture is still waiting.' : st.current ? `Keep your ${st.current}-day streak going.` : gone ? 'Fresh start. One picture and we are back.' : 'One picture is all it takes.'
  let k = 0
  return (
    <main className="learn">
      <section className="hero">
        <div className="hphoto"><img src={`./img/${img.id}.webp`} alt="Today’s clinical photo" width={img.w} height={img.h} /></div>
        <div className="htext">
          <h1>{done ? 'Today’s picture is done' : 'What is this?'}</h1>
          <p>{done ? <>It was <b>{E.COND[daily[0].cond].name}</b>. A new one arrives at midnight.</> : 'Today’s picture is the same for everyone on your track.'}</p>
          {!done && <button className="btn gold" onClick={() => start({ title: 'today’s picture', questions: daily, daily: true })}>Name today’s picture</button>}
          {due.length > 0 && <button className={`btn ${done ? 'gold' : 'line'}`} onClick={() => start({ title: 'your review', questions: E.buildSession(due.slice(0, 10), Math.random, false, s) })}><Icon n="review" s={20} />Review {plural(Math.min(10, due.length), 'picture')}</button>}
          {seen > 0 && <button className="btn line" onClick={() => start({ title: 'describe practice', questions: E.describeSession(s) })}>Practice describing</button>}
          <div className="goal"><span>{Math.min(seen, s.goal)} of {s.goal} today</span><Bar v={seen} max={s.goal} label="Daily goal" /></div>
        </div>
        <div className="melsay"><Mel mood={done ? 'cheer' : gone ? 'sleepy' : 'happy'} size={92} /><p>{say}</p></div>
      </section>
      {UNITS.map((u, i) => {
        const [layer, color] = LAYERS[i], deep = i > 4, locked = deep && !open
        return (
          <section key={u.id} className={`layer ${deep ? 'deep' : ''}`} style={{ '--layer': color } as CSSProperties} aria-labelledby={u.id}>
            <svg className="wave" viewBox="0 0 1200 40" preserveAspectRatio="none" aria-hidden="true"><path d={deep ? 'M0 40V22Q50 -8 100 22T200 22T300 22T400 22T500 22T600 22T700 22T800 22T900 22T1000 22T1100 22T1200 22V40Z' : 'M0 40V20Q150 -6 300 20T600 20T900 20T1200 20V40Z'} fill={color} /></svg>
            <header><p className="depth">{layer}</p><h2 id={u.id}>{u.name}</h2><p>{u.blurb}</p>
              {i === 5 && locked && <p className="gate"><Icon n="lock" s={18} />Pass all five checkpoints above, or switch to the dermatology track in Me.</p>}</header>
            <ol>
              {E.LESSONS.filter(l => l.unit === u.id).map(l => {
                const can = E.lessonOpen(s, l), got = s.lessons[l.id] ?? 0, here = l.id === next?.id
                return (
                  <li key={l.id} style={{ '--x': `${SWING[k++ % SWING.length]}px` } as CSSProperties}>
                    {here && <span className="bubble">Start</span>}
                    <button className={`node ${got ? 'done' : ''} ${here ? 'here' : ''} ${l.checkpoint ? 'check' : ''}`} disabled={!can}
                      aria-label={`${u.name}, ${l.title}${got ? `, ${got} of 3 stars` : can ? '' : ', locked'}`} onClick={() => start({ title: l.title === 'Checkpoint' ? 'this checkpoint' : 'this lesson', questions: E.lessonQuestions(l, Math.random, s), lesson: l.id })}>
                      <Icon n={!can ? 'lock' : l.checkpoint ? 'flag' : got ? 'check' : 'star'} s={34} />
                    </button>
                    <span className="nlabel">{l.title}</span>
                    {got > 0 && <span className="nstars" aria-hidden="true">{[1, 2, 3].map(n => <i key={n} className={n <= got ? 'on' : ''}><Icon n="star" s={15} /></i>)}</span>}
                  </li>
                )
              })}
            </ol>
          </section>
        )
      })}
      <footer className="fine deepfoot">For education only. Not medical advice. Pictures are open-licensed; each one links to its source.</footer>
    </main>
  )
}
