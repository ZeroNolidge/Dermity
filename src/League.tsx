import { useEffect, useState, type FormEvent } from 'react'
import type { Group, Score } from './cloud'
import * as E from './engine'
import Mel from './Mel'
import type { Store } from './store'
import { Icon } from './ui'

const MSG: Record<string, string> = {
  'auth/invalid-credential': 'That email and password do not match.', 'auth/wrong-password': 'That email and password do not match.', 'auth/user-not-found': 'That email and password do not match.', 'auth/email-already-in-use': 'That email already has an account. Sign in instead.',
  'auth/weak-password': 'Use at least 6 characters for the password.', 'auth/invalid-email': 'That email address does not look right.',
  'auth/too-many-requests': 'Too many tries. Wait a few minutes, then try again.', 'auth/network-request-failed': 'No connection. Check your network and try again.',
  'auth/popup-blocked': 'Your browser blocked the Google window. Allow pop-ups for this site and try again.', 'auth/popup-closed-by-user': 'The Google window closed before sign-in finished. Try again.', 'auth/cancelled-popup-request': '',
}
const explain = (e: unknown) => { const c = (e as { code?: string }).code; return c ? MSG[c] ?? `That did not work. Try again in a moment. (${c})` : (e as Error).message }

export function SignIn({ store }: { store: Store }) {
  const [mode, setMode] = useState<'in' | 'up'>('in'), [note, setNote] = useState(''), [busy, setBusy] = useState(false), [email, setEmail] = useState(''), [pw, setPw] = useState('')
  const c = store.cloud!, go = async (f: () => Promise<unknown>, ok = '') => { setBusy(true); setNote(''); try { await f(); setNote(ok) } catch (e) { setNote(explain(e)) } setBusy(false) }
  return (
    <div className="card signin">
      <h2>{mode === 'in' ? 'Sign in' : 'Create an account'}</h2>
      <p>Your progress so far comes with you.</p>
      <button className="btn line" disabled={busy} onClick={() => go(c.google)}>Continue with Google</button>
      <form onSubmit={e => { e.preventDefault(); void go(() => mode === 'in' ? c.emailIn(email, pw) : c.emailUp(email, pw)) }}>
        <label htmlFor="em">Email</label><input id="em" type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} />
        <label htmlFor="pw">Password</label><input id="pw" type="password" required minLength={6} autoComplete={mode === 'in' ? 'current-password' : 'new-password'} value={pw} onChange={e => setPw(e.target.value)} />
        <button className="btn" disabled={busy}>{mode === 'in' ? 'Sign in' : 'Create account'}</button>
      </form>
      <p role="status" className="note">{note}</p>
      <button className="link" onClick={() => { setMode(mode === 'in' ? 'up' : 'in'); setNote('') }}>{mode === 'in' ? 'I need an account' : 'I have an account'}</button>
      {mode === 'in' && <button className="link" onClick={() => email ? go(() => c.reset(email), 'If that email has an account, a reset link is on its way.') : setNote('Type your email first.')}>Forgot password</button>}
    </div>
  )
}

export default function League({ store, signInOnly }: { store: Store; signInOnly?: boolean }) {
  const { cloud, user, group, state } = store
  const [rows, setRows] = useState<Score[] | null>(null), [fail, setFail] = useState(false), [note, setNote] = useState(''), [busy, setBusy] = useState(false), [sure, setSure] = useState(false)
  const week = E.weekKey(E.dayKey())
  useEffect(() => { setRows(null); setFail(false); if (cloud && group) return cloud.watchScores(group.code, setRows, () => setFail(true)) }, [cloud, group, week])
  if (cloud && !user) return <main className={signInOnly ? '' : 'wrap'}>{!signInOnly && <><h1>Residency league</h1><p className="lead">Sign in to save progress across devices and race your co-residents each week.</p></>}<SignIn store={store} /></main>
  if (!cloud) return <main className="wrap center"><Mel mood="think" size={150} /><h1>Residency league</h1><p className="lead">Weekly rankings for your program will show here once sign-in is set up. Your progress is saved on this device until then.</p></main>

  const act = async (e: FormEvent<HTMLFormElement>, f: (v: string) => Promise<Group>) => {
    e.preventDefault(); const v = String(new FormData(e.currentTarget).get('v')).trim(); if (!v) return
    setBusy(true); setNote(''); try { store.setGroup(await f(v)) } catch (x) { setNote(explain(x)) } setBusy(false)
  }
  if (!group) return (
    <main className="wrap"><h1>Residency league</h1><p className="lead">Race your co-residents for the most XP each week. Everyone in a league sees each other’s name, weekly XP and streak.</p>
      <div className="two">
        <form className="card" onSubmit={e => act(e, v => cloud.joinGroup(user!.uid, v, state))}><h2>Join with a code</h2><label htmlFor="code">8-character code</label><input id="code" name="v" maxLength={12} autoCapitalize="characters" autoComplete="off" required /><button className="btn" disabled={busy}>Join league</button></form>
        <form className="card" onSubmit={e => act(e, v => cloud.createGroup(user!.uid, v, state))}><h2>Start one</h2><label htmlFor="lname">League name</label><input id="lname" name="v" maxLength={60} placeholder="Internal Medicine 2027" required /><button className="btn line" disabled={busy}>Create league</button></form>
      </div><p role="status" className="note">{note}</p></main>
  )
  const days = 7 - Math.round((Date.parse(E.dayKey()) - Date.parse(week)) / 864e5)
  return (
    <main className="wrap"><h1>{group.name}</h1>
      <p className="lead">{days === 1 ? 'Last day. XP resets at midnight.' : `${days} days left this week.`}</p>
      {fail ? <p className="warn">The rankings did not load. Check your connection and reopen this page.</p> : !rows ? <p>Loading rankings</p> :
        <ol className="ranks">{rows.map((r, i) => <li key={r.uid} className={r.uid === user!.uid ? 'mine' : ''}><b className="rank">{i + 1}</b><span className="who">{r.name}{r.uid === user!.uid && ' (you)'}</span><span className="rs"><Icon n="flame" s={16} />{r.streak}</span><b>{r.xp} XP</b></li>)}</ol>}
      {rows?.length === 1 && <p>Just you so far. Send the code to your co-residents.</p>}
      <div className="card invite"><span>Invite code</span><code>{group.code}</code>
        <button className="link" onClick={() => navigator.clipboard?.writeText(group.code).then(() => setNote('Copied.'), () => setNote('Select the code to copy it.'))}>Copy</button></div>
      <p role="status" className="note">{note}</p>
      {sure ? <p>Leave this league? Your own progress stays. <button className="link" onClick={() => { setSure(false); cloud.leaveGroup(user!.uid, group.code, state).then(() => store.setGroup(null), e => setNote(explain(e))) }}>Yes, leave</button> <button className="link" onClick={() => setSure(false)}>Stay</button></p>
        : <button className="link" onClick={() => setSure(true)}>Leave league</button>}
    </main>
  )
}
