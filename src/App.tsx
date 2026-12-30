import { useEffect, useMemo, useState } from 'react'
import Atlas, { Review } from './Atlas'
import * as E from './engine'
import Learn from './Learn'
import League from './League'
import Me from './Me'
import Mel from './Mel'
import Session, { type Run } from './Session'
import { useStore, type Store } from './store'
import { Icon } from './ui'

const TABS = [['learn', 'Learn', 'path'], ['atlas', 'Atlas', 'atlas'], ['league', 'League', 'league'], ['me', 'Me', 'me']] as const
const route = () => location.hash.slice(1) || 'learn'
export const GOALS = [[1, 'Just the daily picture'], [5, 'About 3 minutes'], [10, 'About 6 minutes']] as const

function Onboard({ store }: { store: Store }) {
  const first = store.user && store.state.name ? 1 : 0, [step, setStep] = useState(first), [name, setName] = useState(store.state.name), [track, setTrack] = useState<'core' | 'boards'>('core')
  const finish = (goal: number) => { location.hash = 'learn'; store.update(s => ({ ...s, name: name.trim() || 'Resident', track, goal, profileAt: Date.now() })) }
  return (
    <main className="onboard">
      <Mel mood={step === 2 ? 'cheer' : 'happy'} size={170} />
      {step === 0 && <form onSubmit={e => { e.preventDefault(); setStep(1) }}>
        <h1>Dermity</h1>
        <p className="lead">I’m Mel, a melanocyte. Name one skin picture a day with me and you’ll get good at this.</p>
        <label htmlFor="name">What should I call you?</label>
        <input id="name" value={name} onChange={e => setName(e.target.value)} maxLength={30} autoComplete="nickname" placeholder="First name or nickname" />
        <button className="btn">Get started</button>
        {store.cloud && !store.user && <a className="link" href="#signin">I already have an account</a>}
      </form>}
      {step === 1 && <div>
        <h1>Where are you starting?</h1>
        {store.user && <p>You’re signed in{name && ` as ${name}`}. Two quick questions and you’re set.</p>}
        <div className="picks">
          <button onClick={() => { setTrack('core'); setStep(2) }}><b>Primary care</b><span>Common rashes, infections, skin cancer and emergencies. Board-level topics unlock as you go.</span></button>
          <button onClick={() => { setTrack('boards'); setStep(2) }}><b>Dermatology</b><span>Everything open from day one, including dermoscopy and rare disease.</span></button>
        </div>
        <button className="link" onClick={() => setStep(0)}>{store.user ? 'Change name' : 'Back'}</button>
      </div>}
      {step === 2 && <div>
        <h1>Pick a daily goal</h1>
        <div className="picks">{GOALS.map(([n, t]) => <button key={n} onClick={() => finish(n)}><b>{n === 1 ? '1 picture' : `${n} pictures`}</b><span>{t}</span></button>)}</div>
        <p className="fine">One picture always keeps your streak, whatever goal you pick.</p>
        <button className="link" onClick={() => setStep(1)}>Back</button>
      </div>}
      <p className="fine">For education only. Not medical advice.</p>
    </main>
  )
}

export default function App() {
  const store = useStore(), { state } = store
  const [tab, setTab] = useState(route), [run, setRun] = useState<Run | null>(null), [today, setToday] = useState(E.dayKey())
  useEffect(() => {
    const h = () => { setTab(route()); scrollTo(0, 0) }, t = () => setToday(E.dayKey())
    addEventListener('hashchange', h); document.addEventListener('visibilitychange', t); const i = setInterval(t, 30000)
    return () => { removeEventListener('hashchange', h); document.removeEventListener('visibilitychange', t); clearInterval(i) }
  }, [])
  const st = useMemo(() => E.streak(state.days, today), [state.days, today]), day = state.days[today]

  if (tab === 'review') return <Review />
  if (!store.ready) return <main className="onboard"><Mel mood="sleepy" size={150} /><p className="lead">Waking Mel up</p></main>
  if (!state.name || !state.profileAt) return tab === 'signin' && store.cloud && !store.user
    ? <main className="onboard"><League store={store} signInOnly /><a className="link" href="#learn">Back</a></main> : <Onboard key={store.user?.uid} store={store} />
  if (run) return <Session run={run} store={store} onExit={() => { setRun(null); setToday(E.dayKey()) }} />
  const now = TABS.some(t => t[0] === tab) ? tab : 'learn'
  return (
    <div className="shell">
      <nav aria-label="Main">
        <a className="brand" href="#learn"><Mel size={44} />Dermity</a>
        {TABS.map(([id, label, icon]) => <a key={id} href={`#${id}`} aria-current={now === id ? 'page' : undefined}><Icon n={icon} s={26} />{label}</a>)}
      </nav>
      <div className="page">
        <header className="stats">
          <span className={st.doneToday ? 'st lit' : 'st'} title={st.doneToday ? 'Streak safe for today' : 'Answer one picture to keep your streak'}><Icon n="flame" /><b>{st.current}</b> day streak</span>
          <span className="st ice"><Icon n="snow" s={19} /><b>{st.freezes}</b><span className="wide"> {st.freezes === 1 ? 'freeze' : 'freezes'}</span></span>
          <span className="st"><Icon n="bolt" s={19} /><b>{day?.x ?? 0}</b> XP today</span>
        </header>
        {!store.stored && <p className="warn" role="status">This browser is blocking storage, so progress will be lost when you close the page.</p>}
        {now === 'learn' && <Learn store={store} today={today} st={st} start={setRun} />}
        {now === 'atlas' && <Atlas state={state} today={today} start={setRun} />}
        {now === 'league' && <League store={store} />}
        {now === 'me' && <Me store={store} today={today} st={st} />}
      </div>
    </div>
  )
}
